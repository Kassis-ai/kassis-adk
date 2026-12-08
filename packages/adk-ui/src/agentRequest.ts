/** Calls an OpenAI-style chat endpoint. OpenAI GPT-6 tool calls use the Responses API. */

interface ToolSpec {
  type: 'function';
  function: { name: string; description: string; parameters: { type: string; properties: Record<string, unknown>; required?: string[] } };
}

const TOOLS: ToolSpec[] = [
  { type: 'function', function: { name: 'find_core_feature', description: 'Map a need to a core feature.', parameters: { type: 'object', properties: { need: { type: 'string' } } } } },
  { type: 'function', function: { name: 'get_facade', description: 'Read one facade method.', parameters: { type: 'object', properties: { method: { type: 'string' } } } } },
  { type: 'function', function: { name: 'list_open_questions', description: 'Skill questions the BRDs do not answer.', parameters: { type: 'object', properties: {} } } },
  { type: 'function', function: { name: 'ask_user', description: 'Add one business or data-provenance question. Call it once per question in the same turn. A follow-up sets parentId.', parameters: { type: 'object', properties: { questionId: { type: 'string' }, parentId: { type: 'string' }, question: { type: 'string' }, passage: { type: 'string' } }, required: ['questionId', 'question', 'passage'] } } },
  { type: 'function', function: { name: 'choose_rung', description: 'Pick the lowest rung after the lookup tools.', parameters: { type: 'object', properties: { statement: { type: 'string' } }, required: ['statement'] } } },
  { type: 'function', function: { name: 'write_requirements', description: 'Write REQUIREMENTS.md. Do not invent a Must.', parameters: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'] } } },
  { type: 'function', function: { name: 'write_plan', description: 'Write PLAN.md using only the five rungs.', parameters: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'] } } },
  { type: 'function', function: { name: 'write_gaps', description: 'Write GAPS.md for gap rows.', parameters: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'] } } },
  { type: 'function', function: { name: 'scaffold', description: 'Scaffold code rows with the package command after accept.', parameters: { type: 'object', properties: {} } } },
  { type: 'function', function: { name: 'run_checks', description: 'Run check, conformance, test, and requirements after accept.', parameters: { type: 'object', properties: {} } } },
];

export interface AgentMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_call_id?: string;
  tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[];
  output?: unknown[];
}

export interface AgentReply {
  content: string;
  toolCalls: { id: string; name: string; arguments: Record<string, unknown> }[];
  output?: unknown[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function argumentsOf(value: unknown): Record<string, unknown> {
  if (isRecord(value)) return value;
  if (typeof value !== 'string' || !value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function responsesUrl(endpoint: string): string | null {
  try {
    const url = new URL(endpoint);
    if (url.hostname !== 'api.openai.com' || !url.pathname.endsWith('/chat/completions')) return null;
    url.pathname = url.pathname.replace(/\/chat\/completions$/, '/responses');
    return url.toString();
  } catch {
    return null;
  }
}

function responseInput(messages: readonly AgentMessage[]): unknown[] {
  const input: unknown[] = [];
  for (const message of messages) {
    if (message.role === 'system') {
      input.push({ role: 'developer', content: message.content });
      continue;
    }
    if (message.role === 'user') {
      input.push({ role: 'user', content: message.content });
      continue;
    }
    if (message.role === 'tool') {
      input.push({ type: 'function_call_output', call_id: message.tool_call_id ?? '', output: message.content });
      continue;
    }
    if (message.output && message.output.length > 0) {
      input.push(...message.output);
      continue;
    }
    for (const call of message.tool_calls ?? []) {
      input.push({ type: 'function_call', call_id: call.id, name: call.function.name, arguments: call.function.arguments });
    }
    if (message.content) input.push({ role: 'assistant', content: message.content });
  }
  return input;
}

function parseChat(body: unknown): AgentReply {
  const root = isRecord(body) ? body : {};
  const choices = Array.isArray(root.choices) ? root.choices : [];
  const first = isRecord(choices[0]) ? choices[0] : {};
  const message = isRecord(first.message) ? first.message : isRecord(root.message) ? root.message : root;
  const content = typeof message.content === 'string' ? message.content : '';
  const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  const toolCalls = calls.flatMap((call, index) => {
    const record = isRecord(call) ? call : {};
    const fn = isRecord(record.function) ? record.function : record;
    const name = typeof fn.name === 'string' ? fn.name : '';
    if (!name) return [];
    const id = typeof record.id === 'string' ? record.id : `call_${index}`;
    return [{ id, name, arguments: argumentsOf(fn.arguments) }];
  });
  return { content, toolCalls };
}

function parseResponses(body: unknown): AgentReply {
  const root = isRecord(body) ? body : {};
  const output = Array.isArray(root.output) ? root.output.filter((item) => isRecord(item)) : [];
  const parts: string[] = [];
  const toolCalls: AgentReply['toolCalls'] = [];
  for (const item of output) {
    if (!isRecord(item)) continue;
    if (item.type === 'function_call' && typeof item.name === 'string') {
      const id = typeof item.call_id === 'string' ? item.call_id : `call_${toolCalls.length}`;
      toolCalls.push({ id, name: item.name, arguments: argumentsOf(item.arguments) });
    }
    if (item.type === 'message' && Array.isArray(item.content)) {
      for (const part of item.content) {
        if (isRecord(part) && typeof part.text === 'string') parts.push(part.text);
      }
    }
  }
  return { content: parts.join('\n'), toolCalls, output };
}

async function failureText(response: Response): Promise<string> {
  const text = await response.text();
  try {
    const body = JSON.parse(text) as unknown;
    if (isRecord(body) && isRecord(body.error) && typeof body.error.message === 'string') return body.error.message.slice(0, 240);
  } catch {
    // The body is not JSON. The status line still names the failure.
  }
  return text.replace(/\s+/g, ' ').trim().slice(0, 240);
}

export async function completeAgent(
  agent: { endpoint: string; key: string; model: string },
  messages: readonly AgentMessage[],
  fetchImpl: typeof fetch
): Promise<AgentReply> {
  const responses = responsesUrl(agent.endpoint);
  const gpt6 = agent.model.startsWith('gpt-6');
  const response = await fetchImpl(responses ?? agent.endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${agent.key}` },
    body: JSON.stringify(responses
      ? {
          model: agent.model,
          input: responseInput(messages),
          tools: TOOLS.map((tool) => ({ type: 'function', name: tool.function.name, description: tool.function.description, parameters: tool.function.parameters })),
          ...(gpt6 ? { reasoning: { effort: 'medium' } } : {}),
        }
      : {
          model: agent.model,
          messages,
          tools: TOOLS,
          ...(gpt6 ? { reasoning_effort: 'medium' } : {}),
        }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    const detail = await failureText(response);
    throw new Error(detail ? `Agent endpoint returned ${response.status}: ${detail}` : `Agent endpoint returned ${response.status}`);
  }
  const body = (await response.json()) as unknown;
  return responses ? parseResponses(body) : parseChat(body);
}
