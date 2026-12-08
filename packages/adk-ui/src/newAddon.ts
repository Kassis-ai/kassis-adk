/** A new addon is its own folder under the addons path, with the kit packages installed. */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AdkSession } from './session.ts';
import type { PageState } from './session.ts';
import type { AdkUiHost } from './types.ts';
import { loadState } from './projectState.ts';

function installFailure(result: { stderr?: string; stdout?: string; error?: Error }): string {
  const detail = `${result.stderr ?? ''}\n${result.stdout ?? ''}`
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0 && !line.startsWith('npm warn'));
  const message = detail || result.error?.message || 'npm install failed';
  return `The addon folder was created, but npm install failed. ${message.slice(0, 160)}`;
}

export function beginNewAddon(
  root: string,
  addonId: unknown,
  publisher: unknown,
  host: AdkUiHost,
  fetchImpl: typeof fetch,
  agent: () => { endpoint: string; key: string; model: string } | null
): { ok: false; status: number; error: string } | { ok: true; dir: string; stateFile: string; state: PageState; session: AdkSession } {
  const id = typeof addonId === 'string' ? addonId.trim() : '';
  const owner = typeof publisher === 'string' && publisher.trim() ? publisher.trim() : 'kassis';
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)) return { ok: false, status: 400, error: 'Addon id must be kebab-case' };
  fs.mkdirSync(root, { recursive: true });
  const dir = path.join(root, id);
  if (fs.existsSync(dir) && fs.readdirSync(dir).some((name) => name !== '.git')) {
    return { ok: false, status: 409, error: 'That addon folder already exists' };
  }
  const initialized = host.initAddon(dir, id, owner);
  if (!initialized.ok) return { ok: false, status: 400, error: initialized.issues[0]?.message ?? 'Could not create the addon' };
  const installed = spawnSync('npm', ['install', '--no-audit', '--no-fund'], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 180_000,
    windowsHide: true,
    shell: process.platform === 'win32',
  });
  const stateFile = path.join(dir, '.kassis', 'adk-ui.json');
  const state = loadState(stateFile);
  state.addonId = id;
  state.publisher = owner;
  state.status = 'draft';
  if ((installed.status ?? 1) !== 0) state.error = installFailure(installed);
  return { ok: true, dir, stateFile, state, session: new AdkSession(dir, host, state, fetchImpl, agent) };
}

export function beginUseAddon(
  root: string,
  currentDir: string,
  addonId: unknown,
  publisher: unknown,
  host: AdkUiHost,
  fetchImpl: typeof fetch,
  agent: () => { endpoint: string; key: string; model: string } | null
): ReturnType<typeof beginOpenAddon> {
  const id = typeof addonId === 'string' ? addonId.trim() : '';
  const owner = typeof publisher === 'string' && publisher.trim() ? publisher.trim() : 'kassis';
  const target = path.join(root, id);
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)) return { ok: false, status: 400, error: 'Addon id must be kebab-case' };
  if (path.resolve(currentDir) === path.resolve(target)) return beginOpenAddon(target, host, fetchImpl, agent);
  if (fs.existsSync(target) && fs.readdirSync(target).some((name) => name !== '.git')) return beginOpenAddon(target, host, fetchImpl, agent);
  return beginNewAddon(root, id, owner, host, fetchImpl, agent);
}

export function beginIdle(
  host: AdkUiHost,
  fetchImpl: typeof fetch,
  agent: () => { endpoint: string; key: string; model: string } | null
): { ok: true; dir: string; stateFile: string; state: PageState; session: AdkSession } {
  const dir = path.join(os.tmpdir(), 'kassis-adk-ui-idle');
  fs.mkdirSync(dir, { recursive: true });
  const stateFile = path.join(dir, '.kassis', 'adk-ui.json');
  const state = loadState(stateFile);
  state.addonId = '';
  state.publisher = '';
  state.answers = [];
  state.accepted = false;
  state.built = false;
  state.scaffolded = false;
  state.shipReady = false;
  state.added = [];
  state.checks = [];
  state.published = false;
  state.status = 'draft';
  state.step = 0;
  state.error = '';
  state.note = '';
  return { ok: true, dir, stateFile, state, session: new AdkSession(dir, host, state, fetchImpl, agent) };
}

export function beginOpenAddon(
  target: unknown,
  host: AdkUiHost,
  fetchImpl: typeof fetch,
  agent: () => { endpoint: string; key: string; model: string } | null
): { ok: false; status: number; error: string } | { ok: true; dir: string; stateFile: string; state: PageState; session: AdkSession } {
  const dir = typeof target === 'string' ? path.resolve(target) : '';
  if (!dir || !fs.existsSync(dir)) return { ok: false, status: 404, error: 'That addon folder was not found' };
  const stateFile = path.join(dir, '.kassis', 'adk-ui.json');
  const state = loadState(stateFile);
  return { ok: true, dir, stateFile, state, session: new AdkSession(dir, host, state, fetchImpl, agent) };
}
