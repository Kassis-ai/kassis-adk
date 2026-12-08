import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createAdkUiHost, openBrdQuestions } from '@kassis/addon-cli';
import { planProject } from '../../../../packages/addon-cli/src/kit/projectCommands.ts';
import { startAdkUi, type AdkUiHost } from '@kassis/adk-ui';

const BRD = 'id: score\n\nOpen a case when the score is under 40.\nAsk for approval before close.\nCall VendorScore and store the score.\n';
const REQUIREMENTS = [
  '# Requirements',
  '',
  '| ID | Pri | Requirement |',
  '| --- | --- | --- |',
  '| FR-1 | M | Ask for approval before close |',
  '| FR-2 | M | Call VendorScore and store the score |',
  '',
].join('\n');
const PLAN = [
  '# Plan',
  '',
  '| ID | Rung | Note |',
  '| --- | --- | --- |',
  '| FR-1 | facade | ctx.core.approvals.guard |',
  '| FR-2 | own-code | egress host VendorScore |',
  '',
].join('\n');

let toolCall = 0;

function tool(name: string, args: Record<string, unknown>) {
  toolCall += 1;
  return {
    content: '',
    tool_calls: [
      { id: `call_${name}_${toolCall}`, type: 'function', function: { name, arguments: JSON.stringify(args) } },
    ],
  };
}

function decide(messages: { role?: string; content?: string; tool_calls?: { function?: { name?: string } }[] }[]) {
  const called = new Set<string>();
  const answers = new Map<string, string>();
  for (const message of messages) {
    for (const call of message.tool_calls ?? []) {
      if (call.function?.name) called.add(call.function.name);
    }
    const recorded = /^recorded:([a-z]+):([\s\S]*)$/.exec(message.content ?? '');
    if (recorded?.[1]) answers.set(recorded[1], recorded[2] ?? '');
  }
  const open = openBrdQuestions(
    [{ id: 'score', text: BRD.trim() }],
    [...answers].map(([id, answer]) => ({ id, answer }))
  );
  const accepted = messages.some((message) => (message.content ?? '').includes('Accepted.'));
  if (!called.has('find_core_feature')) return tool('find_core_feature', { need: 'ask for approval' });
  if (!called.has('get_facade')) return tool('get_facade', { method: 'ctx.core.approvals.guard' });
  if (!called.has('list_open_questions')) return tool('list_open_questions', {});
  const next = open[0];
  if (next) return tool('ask_user', { questionId: next.id, question: next.question, passage: next.passage });
  if (!called.has('sign')) return tool('sign', {});
  if (!called.has('write_requirements')) return tool('write_requirements', { markdown: REQUIREMENTS });
  if (!called.has('write_plan')) return tool('write_plan', { markdown: PLAN });
  if (accepted && !called.has('scaffold')) return tool('scaffold', {});
  if (accepted && !called.has('run_checks')) return tool('run_checks', {});
  return { content: accepted ? 'checked' : 'drafted' };
}

async function listen(handler: http.RequestListener): Promise<{ url: string; close: () => Promise<void> }> {
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('no port');
  return {
    url: `http://127.0.0.1:${address.port}/v1/chat/completions`,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

async function readRequest(req: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}

describe('ADK page', () => {
  it('asks, waits, scaffolds after accept, and ships only from the click', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-ui-'));
    const agentConfigPath = path.join(os.tmpdir(), `kassis-ui-agent-${Date.now()}.json`);
    const seen: string[] = [];
    let ships = 0;
    let auth = '';
    const agent = await listen(async (req, res) => {
      auth = String(req.headers.authorization ?? '');
      const body = JSON.parse(await readRequest(req)) as {
        tools?: { function: { name: string } }[];
        messages: { role?: string; content?: string; tool_calls?: { function?: { name?: string } }[] }[];
      };
      for (const item of body.tools ?? []) seen.push(item.function.name);
      const message = decide(body.messages);
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message }] }));
    });
    const catalog = path.join(os.tmpdir(), `kassis-ui-catalog-${Date.now()}.json`);
    process.env.KASSIS_ADK_CATALOG = catalog;
    let unpublished = 0;
    const real = createAdkUiHost();
    const host: AdkUiHost = {
      ...real,
      ship: async () => {
        ships += 1;
        return { ok: true, issues: [], data: { requestId: 'req-1' } };
      },
      unpublish: async () => {
        unpublished += 1;
        return { ok: true, issues: [], data: {} };
      },
    };
    const ui = await startAdkUi({ dir, host, agentConfigPath, fetchImpl: fetch });
    try {
      const page = await fetch(ui.url);
      const script = await fetch(`${ui.url}assets/page.js`);
      expect(await page.text()).toContain('id="root"');
      expect(await script.text()).toContain('Ship');
      const key = 'test-agent-key-should-not-leak';
      await post(ui.url, '/api/project', { addonId: 'score-gate', publisher: 'kassis' });
      const catalogBody = JSON.parse(fs.readFileSync(catalog, 'utf8')) as { addons: { addonId: string }[] };
      expect(catalogBody.addons.some((row) => row.addonId === 'score-gate')).toBe(true);
      await post(ui.url, '/api/agent', { endpoint: agent.url, key, model: 'addon-agent' });
      await post(ui.url, '/api/files', { files: [{ name: 'score.md', text: BRD }] });
      const confirmed = await post(ui.url, '/api/order', {});
      expect(confirmed.confirmed, confirmed.error).toBe(true);
      await post(ui.url, '/api/session', {});
      for (let turn = 0; turn < 8; turn += 1) {
        const state = await get(ui.url);
        const open = state.questions?.find((item) => item.status === 'open');
        if (!open) break;
        await post(ui.url, '/api/answer', {
          id: open.id,
          answer: 'The source data is owned by the compliance team and lives in the case file.',
        });
      }
      const drafted = await get(ui.url);
      expect(drafted.requirements).toContain('FR-1');
      expect(drafted.phase).toBe('drafted');
      expect(fs.existsSync(path.join(dir, 'src'))).toBe(false);
      expect(planProject(dir).ok).toBe(true);
      expect(auth).toBe(`Bearer ${key}`);
      expect(seen).toContain('find_core_feature');
      expect(seen).toContain('get_facade');
      expect(seen).not.toContain('sign');
      expect(seen).not.toContain('deploy');
      expect(ships).toBe(0);
      const built = await post(ui.url, '/api/plan/accept', {});
      expect(fs.existsSync(path.join(dir, 'manifest.json'))).toBe(true);
      expect(built.scaffolded).toBe(true);
      expect(built.checks.map((check) => check.command)).toEqual(['check', 'conformance', 'test', 'requirements']);
      expect(ships).toBe(0);
      if (built.shipReady) {
        const shipped = await post(ui.url, '/api/ship', { key: '', instance: 'http://127.0.0.1:9' });
        expect(shipped.note).toBe('Shipped');
        expect(shipped.published).toBe(true);
        expect(ships).toBe(1);
        const cleared = await post(ui.url, '/api/unpublish', { instance: 'http://127.0.0.1:9' });
        expect(cleared.note).toBe('Unpublished');
        expect(cleared.published).toBe(false);
        expect(unpublished).toBe(1);
      } else {
        const blocked = await fetch(`${ui.url}api/ship`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ key: '', instance: 'http://127.0.0.1:9' }),
        });
        expect(blocked.status).toBe(409);
        expect(ships).toBe(0);
      }
      const tree = walk(dir);
      expect(tree.some((file) => fs.readFileSync(file, 'utf8').includes(key))).toBe(false);
      expect(path.resolve(agentConfigPath).startsWith(path.resolve(dir))).toBe(false);
    } finally {
      await ui.close();
      await agent.close();
      fs.rmSync(dir, { recursive: true, force: true });
      fs.rmSync(agentConfigPath, { force: true });
      fs.rmSync(catalog, { force: true });
      delete process.env.KASSIS_ADK_CATALOG;
    }
  }, 120000);

  it('starts a blank wizard and disables Kassis when a published addon is set to draft', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-ui-reset-'));
    const catalog = path.join(os.tmpdir(), `kassis-ui-catalog-reset-${Date.now()}.json`);
    const agentConfigPath = path.join(os.tmpdir(), `kassis-ui-agent-reset-${Date.now()}.json`);
    process.env.KASSIS_ADK_CATALOG = catalog;
    fs.mkdirSync(path.join(dir, '.kassis'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, '.kassis', 'adk-ui.json'),
      JSON.stringify({
        addonId: 'calculator',
        publisher: 'kassis',
        published: true,
        status: 'published',
        instance: 'http://127.0.0.1:9',
        answers: [{ id: 'data', parentId: '', question: 'Where?', passage: 'Here.', answer: 'kept' }],
        step: 5,
      })
    );
    let unpublished = 0;
    const host: AdkUiHost = {
      ...createAdkUiHost(),
      unpublish: async () => {
        unpublished += 1;
        return { ok: true, issues: [], data: {} };
      },
    };
    const ui = await startAdkUi({ dir, host, agentConfigPath, fetchImpl: fetch });
    try {
      const drafted = await post(ui.url, '/api/addon/draft', { dir: path.resolve(dir) });
      expect(unpublished).toBe(1);
      expect(drafted.status).toBe('draft');
      expect(drafted.published).toBe(false);
      const reset = await post(ui.url, '/api/addon/reset', {});
      expect(reset.addonId).toBe('');
      expect(reset.answers).toEqual([]);
      expect(reset.step).toBe(0);
      const saved = JSON.parse(fs.readFileSync(catalog, 'utf8')) as { addons: { addonId: string; status: string }[] };
      expect(saved.addons.some((row) => row.addonId === 'calculator' && row.status === 'draft')).toBe(true);
    } finally {
      await ui.close();
      fs.rmSync(dir, { recursive: true, force: true });
      fs.rmSync(agentConfigPath, { force: true });
      fs.rmSync(catalog, { force: true });
      delete process.env.KASSIS_ADK_CATALOG;
    }
  });

  it('does not scaffold a configuration-only plan', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-ui-config-'));
    try {
      fs.writeFileSync(
        path.join(dir, 'REQUIREMENTS.md'),
        '| ID | Pri | Requirement |\n| --- | --- | --- |\n| FR-1 | M | Studio already sends this prompt |\n'
      );
      fs.writeFileSync(path.join(dir, 'PLAN.md'), '| ID | Rung | Note |\n| --- | --- | --- |\n| FR-1 | configuration | studio |\n');
      const result = createAdkUiHost().buildAccepted(dir, 'score-gate', 'kassis');
      expect(result.ok).toBe(true);
      expect(result.data.scaffolded).toBe(false);
      expect(fs.existsSync(path.join(dir, 'src'))).toBe(false);
      expect(fs.existsSync(path.join(dir, 'manifest.json'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

interface PageBody {
  confirmed?: boolean;
  error?: string;
  phase?: string;
  requirements?: string;
  pending?: { questionId: string } | null;
  questions?: { id: string; status?: string }[];
  scaffolded?: boolean;
  shipReady?: boolean;
  note?: string;
  published?: boolean;
  status?: string;
  addonId?: string;
  answers?: unknown[];
  step?: number;
  checks: { command: string }[];
}

async function get(url: string): Promise<PageBody> {
  const response = await fetch(`${url}api/state`);
  return (await response.json()) as PageBody;
}

async function post(url: string, pathname: string, body: unknown): Promise<PageBody> {
  const response = await fetch(`${url}${pathname.replace(/^\//, '')}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return (await response.json()) as PageBody;
}

function walk(dir: string): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (entry.isFile()) found.push(full);
  }
  return found;
}
