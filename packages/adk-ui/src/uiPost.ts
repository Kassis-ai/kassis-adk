/** POST handlers for the local page. The open addon lives on `live` so a switch replaces it. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { handleAddonList } from './addonListActions.ts';
import { changeBrd } from './brdActions.ts';
import { beginIdle, beginNewAddon, beginOpenAddon, beginUseAddon } from './newAddon.ts';
import { saveShipConfig, shipAddon, storeChecks, unpublishAddon } from './shipActions.ts';
import { AdkSession, type PageState } from './session.ts';
import { checkAgent, readAddonsRoot, writeAddonsRoot } from './settings.ts';
import type { AdkUiHost } from './types.ts';
import { httpUrl, readDoc, writeAgent, type AgentConfig } from './projectState.ts';

export interface LiveUi {
  dir: string;
  stateFile: string;
  state: PageState;
  session: AdkSession;
  agent: AgentConfig | null;
}

export interface PostDeps {
  host: AdkUiHost;
  fetchImpl: typeof fetch;
  agentFile: string;
  save: () => void;
  view: () => object;
}

export async function postUi(
  pathname: string,
  body: Record<string, unknown>,
  res: http.ServerResponse,
  live: LiveUi,
  deps: PostDeps
): Promise<boolean> {
  const sent = (status: number, payload: unknown): void => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
  };
  if (pathname === '/api/addon/new') return adopt(beginNewAddon(readAddonsRoot(), body.addonId, body.publisher, deps.host, deps.fetchImpl, () => live.agent), res, live, deps, sent);
  if (pathname === '/api/addon/open') return adopt(beginOpenAddon(body.dir, deps.host, deps.fetchImpl, () => live.agent), res, live, deps, sent);
  if (pathname === '/api/addon/use') return adopt(beginUseAddon(readAddonsRoot(), live.dir, body.addonId, body.publisher, deps.host, deps.fetchImpl, () => live.agent), res, live, deps, sent);
  if (pathname === '/api/addon/reset') return resetWizard(res, live, deps, sent);
  if (await handleAddonList(pathname, body, live, deps, sent)) return true;
  if (pathname === '/api/settings') return saveRoot(body, res, deps, sent);
  if (pathname === '/api/agent/health') return agentHealth(res, live, deps, sent);
  if (pathname === '/api/project') return updateProject(body, res, live, deps, sent);
  if (pathname === '/api/agent') return updateAgent(body, res, live, deps, sent);
  if (pathname === '/api/files') return addFiles(body, res, live, deps, sent);
  if (pathname === '/api/order') return confirm(body, res, live, deps, sent);
  if (pathname === '/api/session') return startSession(res, live, deps, sent);
  if (pathname === '/api/answer') return answer(body, res, live, deps, sent);
  if (pathname === '/api/plan/accept') return accept(res, live, deps, sent);
  if (pathname === '/api/checks') return refreshChecks(res, live, deps, sent);
  if (pathname === '/api/plan/rung') return changeRung(body, res, live, deps, sent);
  if (pathname === '/api/ship') return ship(body, res, live, deps, sent);
  if (pathname === '/api/unpublish') return unpublish(body, res, live, deps, sent);
  if (pathname === '/api/config') return saveConfig(body, res, live, deps, sent);
  return false;
}

type Send = (status: number, payload: unknown) => void;

function resetWizard(res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): boolean {
  const instance = live.state.instance;
  const keyPath = live.state.keyPath;
  const opened = beginIdle(deps.host, deps.fetchImpl, () => live.agent);
  opened.state.instance = instance;
  opened.state.keyPath = keyPath;
  return adopt(opened, res, live, deps, sent);
}

function adopt(
  opened: ReturnType<typeof beginOpenAddon>,
  res: http.ServerResponse,
  live: LiveUi,
  deps: PostDeps,
  sent: Send
): boolean {
  if (!opened.ok) {
    sent(opened.status, { error: opened.error });
    return true;
  }
  live.dir = opened.dir;
  live.stateFile = opened.stateFile;
  live.state = opened.state;
  live.session = opened.session;
  deps.save();
  sent(200, deps.view());
  return true;
}

function saveRoot(body: Record<string, unknown>, _res: http.ServerResponse, deps: PostDeps, sent: Send): boolean {
  const root = typeof body.addonsRoot === 'string' ? body.addonsRoot.trim() : '';
  if (!root) {
    sent(400, { error: 'Choose a folder for new addons' });
    return true;
  }
  writeAddonsRoot(root);
  sent(200, deps.view());
  return true;
}

async function agentHealth(res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): Promise<boolean> {
  if (!live.agent) {
    sent(400, { error: 'Save the agent in Settings first' });
    return true;
  }
  sent(200, { ...deps.view(), health: await checkAgent(live.agent.endpoint, live.agent.key, deps.fetchImpl) });
  return true;
}

function updateProject(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): boolean {
  const addonId = typeof body.addonId === 'string' ? body.addonId.trim() : '';
  const publisher = typeof body.publisher === 'string' ? body.publisher.trim() : '';
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(addonId)) {
    sent(400, { error: 'Addon id must be kebab-case' });
    return true;
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(publisher)) {
    sent(400, { error: 'Publisher id must be lowercase' });
    return true;
  }
  live.state.addonId = addonId;
  live.state.publisher = publisher;
  live.state.error = '';
  deps.save();
  sent(200, deps.view());
  return true;
}

function updateAgent(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): boolean {
  const endpoint = httpUrl(typeof body.endpoint === 'string' ? body.endpoint.trim() : '');
  const key = typeof body.key === 'string' ? body.key : '';
  const model = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : 'addon-agent';
  if (!endpoint) {
    sent(400, { error: 'Agent endpoint must be an http(s) URL' });
    return true;
  }
  const nextKey = key || live.agent?.key || '';
  if (!nextKey) {
    sent(400, { error: 'Agent key is required' });
    return true;
  }
  live.agent = { endpoint, key: nextKey, model };
  writeAgent(deps.agentFile, live.agent);
  live.session = new AdkSession(live.dir, deps.host, live.state, deps.fetchImpl, () => live.agent);
  live.state.error = '';
  deps.save();
  sent(200, deps.view());
  return true;
}

function addFiles(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): boolean {
  const changed = changeBrd(live.dir, body, deps.host);
  if (changed.status === 400 && changed.report.reason === 'That file name is not allowed') {
    sent(400, { error: changed.report.reason });
    return true;
  }
  live.state.error = changed.report.ok || changed.report.reason === 'no documents' ? '' : changed.report.reason;
  deps.save();
  sent(changed.status, deps.view());
  return true;
}

function confirm(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): boolean {
  const ids = Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === 'string') : undefined;
  const report = deps.host.confirmBrd(live.dir, ids);
  live.state.error = report.ok ? '' : report.reason;
  deps.save();
  sent(report.ok ? 200 : 400, deps.view());
  return true;
}

async function startSession(_res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): Promise<boolean> {
  live.state.error = '';
  await live.session.start();
  deps.save();
  sent(200, deps.view());
  return true;
}

async function answer(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): Promise<boolean> {
  const requested = typeof body.id === 'string' ? body.id : '';
  const id = requested || live.session.pending?.questionId || '';
  const text = typeof body.answer === 'string' ? body.answer : '';
  if (!text.trim()) {
    sent(400, { error: 'Answer the question before continuing' });
    return true;
  }
  await live.session.answer(id, text.trim());
  deps.save();
  sent(200, deps.view());
  return true;
}

function refreshChecks(_res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): boolean {
  storeChecks(live.state, deps.host.runChecks(live.dir));
  deps.save();
  sent(200, deps.view());
  return true;
}

async function accept(_res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): Promise<boolean> {
  if (!readDoc(live.dir, 'REQUIREMENTS.md') || !readDoc(live.dir, 'PLAN.md')) {
    sent(400, { error: 'The plan files are not written yet' });
    return true;
  }
  live.state.error = '';
  await live.session.accept();
  deps.save();
  sent(200, deps.view());
  return true;
}

async function changeRung(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): Promise<boolean> {
  const id = typeof body.id === 'string' ? body.id : '';
  const rung = typeof body.rung === 'string' ? body.rung : '';
  const allowed = ['configuration', 'extension-point', 'facade', 'own-code', 'gap'];
  if (!/^(?:FR|NFR)-\d+$/.test(id) || !allowed.includes(rung)) {
    sent(400, { error: 'Rung must be one of the five package rungs' });
    return true;
  }
  const file = path.join(live.dir, 'PLAN.md');
  const current = readDoc(live.dir, 'PLAN.md');
  const next = current.replace(new RegExp(`^(\\|\\s*${id}\\s*\\|)\\s*[a-z-]+(\\s*\\|)`, 'm'), `$1 ${rung} $2`);
  if (next === current) {
    sent(400, { error: `PLAN.md has no row ${id}` });
    return true;
  }
  fs.writeFileSync(file, next);
  live.state.built = false;
  live.state.shipReady = false;
  if (live.agent && live.session.canContinue()) {
    await live.session.rewrite(`The end user set ${id} to ${rung}. Rewrite REQUIREMENTS.md and PLAN.md. Do not sign or deploy.`);
  }
  deps.save();
  sent(200, deps.view());
  return true;
}

async function ship(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): Promise<boolean> {
  const result = await shipAddon(live.state, live.dir, body, deps.host);
  if (result.status !== 409) deps.save();
  sent(result.status, result.status === 409 ? { error: result.error } : deps.view());
  return true;
}

function saveConfig(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): boolean {
  saveShipConfig(live.state, body);
  deps.save();
  sent(200, deps.view());
  return true;
}

async function unpublish(body: Record<string, unknown>, _res: http.ServerResponse, live: LiveUi, deps: PostDeps, sent: Send): Promise<boolean> {
  const result = await unpublishAddon(live.state, live.dir, body, deps.host);
  if (result.status !== 409) deps.save();
  sent(result.status, result.status === 409 ? { error: result.error } : deps.view());
  return true;
}
