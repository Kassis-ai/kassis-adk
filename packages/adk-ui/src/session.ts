/**
 * One plugged-in agent. It can look up facades and draft the plan.
 * Sign and deploy are not tools.
 */
import fs from 'node:fs';
import path from 'node:path';
import { completeAgent, type AgentMessage } from './agentRequest.ts';
import { askRefusal } from './questionGuard.ts';
import type { AdkUiHost, UiResult } from './types.ts';

export interface PageState {
  addonId: string;
  publisher: string;
  answers: { id: string; parentId: string; question: string; passage: string; answer: string }[];
  accepted: boolean;
  built: boolean;
  note: string;
  error: string;
  scaffolded: boolean;
  shipReady: boolean;
  added: string[];
  checks: { command: string; ok: boolean; issues: { code: string; message: string }[] }[];
  instance: string;
  keyPath: string;
  published: boolean;
  status: 'draft' | 'published' | 'revoked';
  step: number;
}

interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function checksOf(data: UiResult['data']): PageState['checks'] {
  if (!Array.isArray(data.checks)) return [];
  return data.checks.flatMap((item) => {
    if (!isRecord(item) || typeof item.command !== 'string' || typeof item.ok !== 'boolean') return [];
    const issues = Array.isArray(item.issues)
      ? item.issues.flatMap((issue) => {
          if (!isRecord(issue) || typeof issue.code !== 'string' || typeof issue.message !== 'string') return [];
          return [{ code: issue.code, message: issue.message }];
        })
      : [];
    return [{ command: item.command, ok: item.ok, issues }];
  });
}

export class AdkSession {
  pending: { toolCallId: string; questionId: string; question: string; passage: string } | null = null;
  private messages: AgentMessage[] = [];
  private readonly dir: string;
  private readonly host: AdkUiHost;
  private readonly state: PageState;
  private readonly fetchImpl: typeof fetch;
  private readonly agent: () => { endpoint: string; key: string; model: string } | null;
  private followParent = '';

  constructor(
    dir: string,
    host: AdkUiHost,
    state: PageState,
    fetchImpl: typeof fetch,
    agent: () => { endpoint: string; key: string; model: string } | null
  ) {
    this.dir = dir;
    this.host = host;
    this.state = state;
    this.fetchImpl = fetchImpl;
    this.agent = agent;
  }

  async start(): Promise<void> {
    const ordered = this.host.orderedBrd(this.dir);
    if (!ordered.ok) throw new Error(ordered.reason);
    const brd = ordered.documents.map((doc, index) => `## ${index + 1}. ${doc.id}\n\n${doc.text}`).join('\n\n');
    this.messages = [
      { role: 'system', content: this.host.instructionText(this.dir) },
      {
        role: 'user',
        content: `BRDs in confirmed order:\n\n${brd}\n\nThe page already shows the open business questions together. Call ask_user for any other business or data-provenance gap, all in this turn, then stop. A follow-up sets parentId to the question it continues. Do not ask how Kassis permissions, screens, login, or cases work. Look those up with find_core_feature and get_facade. Do not repeat a question. Do not write a Must row before the answers. Do not ask the user to accept or approve. Do not sign or deploy.`,
      },
    ];
    this.pending = null;
    await this.loop(4);
  }

  async answer(id: string, text: string): Promise<void> {
    const known = this.state.answers.find((item) => item.id === id) ?? this.open().find((item) => item.id === id);
    if (!known) throw new Error('That question is not on the page.');
    this.pending = null;
    this.state.answers = [
      ...this.state.answers.filter((item) => item.id !== id),
      {
        id,
        parentId: 'parentId' in known && typeof known.parentId === 'string' ? known.parentId : '',
        question: known.question,
        passage: known.passage,
        answer: text,
      },
    ];
    if (this.messages.length === 0) return;
    this.followParent = id;
    this.messages.push({
      role: 'user',
      content: `recorded:${id}:${text}\nIf that leaves a business or data-provenance gap, call ask_user once with parentId "${id}". Otherwise write the draft and stop. Do not repeat a question. Do not ask how Kassis works.`,
    });
    try {
      await this.loop(6);
    } finally {
      this.followParent = '';
    }
  }

  canContinue(): boolean {
    return this.messages.length > 0;
  }

  async accept(): Promise<void> {
    this.state.accepted = true;
    if (this.agent() && this.messages.length > 0) {
      this.messages.push({
        role: 'user',
        content:
          'Accepted once. Scaffold facade, extension-point, and own-code rows, reusing Kassis facades and guardrails. Record gap rows in GAPS.md. Do not ask the user to accept again. Do not sign or deploy.',
      });
      await this.loop(4);
    }
    this.applyBuild(this.host.buildAccepted(this.dir, this.state.addonId, this.state.publisher));
  }

  async rewrite(note: string): Promise<void> {
    this.messages.push({ role: 'user', content: note });
    await this.loop(4);
  }

  private open() {
    return this.host.openQuestions(this.dir, this.state.answers);
  }

  private applyBuild(result: UiResult): void {
    this.state.built = true;
    this.state.scaffolded = result.data.scaffolded === true;
    this.state.shipReady = result.data.shipReady === true;
    this.state.added = Array.isArray(result.data.added)
      ? result.data.added.filter((item): item is string => typeof item === 'string')
      : [];
    const checks = checksOf(result.data);
    if (checks.length > 0) this.state.checks = checks;
    this.state.error = !result.ok && result.issues[0] ? result.issues[0].message : '';
  }

  private execute(call: ToolCall): string {
    const name = call.name;
    if (name === 'sign' || name === 'deploy') {
      return 'The agent cannot sign or deploy. The end user clicks Ship.';
    }
    if (name === 'find_core_feature' || name === 'get_facade') {
      return JSON.stringify(this.host.callTool(name, call.arguments));
    }
    if (name === 'list_open_questions') {
      const ordered = this.host.orderedBrd(this.dir);
      if (!ordered.ok) return ordered.reason;
      return JSON.stringify(this.open());
    }
    if (name === 'choose_rung') {
      const statement = typeof call.arguments.statement === 'string' ? call.arguments.statement : '';
      return JSON.stringify(this.host.chooseRung(statement));
    }
    if (name === 'write_requirements' || name === 'write_plan' || name === 'write_gaps') {
      return this.writeDraft(name, call.arguments);
    }
    if (name === 'scaffold') {
      if (!this.state.accepted) return 'Accept the plan before scaffold.';
      const result = this.host.buildAccepted(this.dir, this.state.addonId, this.state.publisher);
      this.applyBuild(result);
      return JSON.stringify(result.data);
    }
    if (name === 'run_checks') {
      if (!this.state.accepted) return 'Accept the plan before the package checks.';
      const result = this.host.runChecks(this.dir);
      this.state.shipReady = result.data.shipReady === true;
      this.state.checks = checksOf(result.data);
      return JSON.stringify(result.data);
    }
    return 'The agent cannot run that action.';
  }

  private writeDraft(name: string, args: Record<string, unknown>): string {
    const file = name === 'write_requirements' ? 'REQUIREMENTS.md' : name === 'write_plan' ? 'PLAN.md' : 'GAPS.md';
    const markdown = typeof args.markdown === 'string' ? args.markdown : '';
    if (!markdown.trim()) return 'markdown is required';
    const open = this.open();
    if (file !== 'GAPS.md' && open.length > 0) {
      const first = open[0];
      return `Wait for an answer on the page before writing ${file}. Ask ${first?.id}: ${first?.question}`;
    }
    const text = markdown.endsWith('\n') ? markdown : `${markdown}\n`;
    fs.writeFileSync(path.join(this.dir, file), text);
    return `wrote ${file}`;
  }

  private recordAsk(call: ToolCall): string {
    const questionId = typeof call.arguments.questionId === 'string' ? call.arguments.questionId : '';
    const question = typeof call.arguments.question === 'string' ? call.arguments.question : '';
    const passage = typeof call.arguments.passage === 'string' ? call.arguments.passage : '';
    const parentId = typeof call.arguments.parentId === 'string' ? call.arguments.parentId : '';
    if (!questionId || !question) return 'Ask with questionId and question.';
    const refusal = askRefusal(question, questionId, parentId, this.followParent, this.state.answers);
    if (refusal) return refusal;
    this.state.answers = [...this.state.answers, { id: questionId, parentId, question, passage, answer: '' }];
    return '';
  }

  private async loop(maxRounds: number): Promise<void> {
    const agent = this.agent();
    if (!agent) throw new Error('Plug in an agent first.');
    for (let round = 0; round < maxRounds; round += 1) {
      const message = await completeAgent(agent, this.messages, this.fetchImpl);
      const toolCalls = message.toolCalls.map((call) => ({
        id: call.id,
        type: 'function' as const,
        function: { name: call.name, arguments: JSON.stringify(call.arguments) },
      }));
      this.messages.push({
        role: 'assistant',
        content: message.content,
        ...(message.output ? { output: message.output } : {}),
        ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
      });
      if (message.toolCalls.length === 0) {
        this.state.note = message.content;
        this.state.error = '';
        return;
      }
      let asked = 0;
      for (const call of message.toolCalls) {
        if (call.name === 'ask_user') {
          const refusal = this.recordAsk(call);
          this.messages.push({ role: 'tool', tool_call_id: call.id, content: refusal || 'Question added to the page.' });
          if (!refusal) asked += 1;
          continue;
        }
        this.messages.push({ role: 'tool', tool_call_id: call.id, content: this.execute(call) });
      }
      if (asked > 0) {
        this.pending = null;
        this.state.error = '';
        return;
      }
    }
    this.state.error = '';
  }
}
