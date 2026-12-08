import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { AdkSession } from './session.ts';
import type { AdkUiHost } from './types.ts';
import {
  PAGE_HTML,
  inside,
  isRecord,
  loadState,
  logoPath,
  pageScriptPath,
  phaseOf,
  readAgent,
  readBody,
  readDoc,
  rememberAddon,
  workspaceAddons,
} from './projectState.ts';
import { readAddonsRoot } from './settings.ts';
import { postUi, type LiveUi } from './uiPost.ts';

export interface StartAdkUiOptions {
  readonly dir: string;
  readonly host: AdkUiHost;
  readonly agentConfigPath?: string;
  readonly fetchImpl?: typeof fetch;
}

export interface AdkUiHandle {
  readonly url: string;
  close(): Promise<void>;
}

function manifestTier(dir: string): number {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')) as { tier?: unknown };
    if (typeof parsed.tier === 'number' && parsed.tier >= 1) return parsed.tier;
  } catch {
    // A folder that is not an addon yet has no manifest. New addons from this page are tier 2.
  }
  return 2;
}

export async function startAdkUi(options: StartAdkUiOptions): Promise<AdkUiHandle> {
  const live: LiveUi = {
    dir: path.resolve(options.dir),
    stateFile: '',
    state: loadState(path.join(path.resolve(options.dir), '.kassis', 'adk-ui.json')),
    session: undefined as unknown as AdkSession,
    agent: null,
  };
  live.stateFile = path.join(live.dir, '.kassis', 'adk-ui.json');
  fs.mkdirSync(live.dir, { recursive: true });
  const agentFile = options.agentConfigPath ?? path.join(os.homedir(), '.kassis', 'adk-ui-agent.json');
  if (inside(live.dir, agentFile)) throw new Error('The agent key file must stay outside the addon folder');
  const script = pageScriptPath();
  const logo = logoPath();
  if (!fs.existsSync(script) || !fs.existsSync(logo)) {
    throw new Error('Build @kassis/adk-ui before starting the page');
  }
  live.agent = readAgent(agentFile);
  const fetchImpl = options.fetchImpl ?? fetch;
  live.session = new AdkSession(live.dir, options.host, live.state, fetchImpl, () => live.agent);
  const save = (): void => {
    fs.mkdirSync(path.dirname(live.stateFile), { recursive: true });
    fs.writeFileSync(live.stateFile, `${JSON.stringify(live.state, null, 2)}\n`);
    try { rememberAddon(live.dir, live.state); } catch { /* The folder file is the copy that reopens. */ }
  };
  const view = () => ({
    addonId: live.state.addonId,
    publisher: live.state.publisher,
    tier: manifestTier(live.dir),
    plugged: live.agent !== null,
    endpoint: live.agent?.endpoint ?? '',
    model: live.agent?.model ?? 'addon-agent',
    order: options.host.inspectBrd(live.dir),
    confirmed: options.host.orderedBrd(live.dir).ok,
    questions: options.host.orderedBrd(live.dir).ok ? options.host.reviewQuestions(live.dir, live.state.answers) : [],
    answers: live.state.answers,
    pending: live.session.pending ? { ...live.session.pending, id: live.session.pending.questionId } : null,
    requirements: readDoc(live.dir, 'REQUIREMENTS.md'),
    plan: readDoc(live.dir, 'PLAN.md'),
    phase: phaseOf(live.state, live.session, options.host.orderedBrd(live.dir).ok, live.dir),
    checks: live.state.checks,
    scaffolded: live.state.scaffolded,
    shipReady: live.state.shipReady,
    added: live.state.added,
    note: live.state.note,
    error: live.state.error,
    instance: live.state.instance,
    keyPath: live.state.keyPath,
    published: live.state.published,
    folder: live.dir,
    status: live.state.status,
    step: live.state.step,
    addonsRoot: readAddonsRoot(),
    addons: workspaceAddons(readAddonsRoot(), live.dir, live.state),
  });

  async function route(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(PAGE_HTML);
      return;
    }
    if (req.method === 'GET' && url.pathname === '/assets/page.js') {
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
      res.end(fs.readFileSync(script));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/assets/logo.png') {
      res.writeHead(200, { 'content-type': 'image/png' });
      res.end(fs.readFileSync(logo));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/state') {
      send(res, 200, view());
      return;
    }
    if (req.method !== 'POST') {
      send(res, 404, { error: 'Not found' });
      return;
    }
    const parsed = await readBody(req);
    const body = isRecord(parsed) ? parsed : {};
    const handled = await postUi(url.pathname, body, res, live, {
      host: options.host,
      fetchImpl,
      agentFile,
      save,
      view,
    });
    if (!handled) send(res, 404, { error: 'Not found' });
  }

  const server = http.createServer(async (req, res) => {
    try {
      await route(req, res);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The page failed';
      send(res, 400, { error: message });
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('UI server has no port');
  return {
    url: `http://127.0.0.1:${address.port}/`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

function send(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}
