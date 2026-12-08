/** Addon page state. The agent key is not stored here. */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AdkSession, PageState } from './session.ts';

export interface AgentConfig {
  endpoint: string;
  key: string;
  model: string;
}

export function inside(parent: string, child: string): boolean {
  const relative = path.relative(path.resolve(parent), path.resolve(child));
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export function browserAsset(name: string): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(here, 'browser', name),
    path.resolve(here, '../dist/browser', name),
    path.resolve(here, '../assets', name),
  ];
  return candidates.find((file) => fs.existsSync(file)) ?? '';
}

export function pageScriptPath(): string {
  return browserAsset('page.js');
}

export function logoPath(): string {
  return browserAsset('logo.png');
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function blankState(): PageState {
  return {
    addonId: '',
    publisher: '',
    answers: [],
    accepted: false,
    built: false,
    note: '',
    error: '',
    scaffolded: false,
    shipReady: false,
    added: [],
    checks: [],
    instance: '',
    keyPath: '',
    published: false,
    status: 'draft',
    step: 0,
  };
}

export function loadState(file: string): PageState {
  const state = storedState(file);
  if (!state.addonId) applyCatalog(state, path.dirname(path.dirname(file)));
  return state;
}

function storedState(file: string): PageState {
  if (!fs.existsSync(file)) return blankState();
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
  } catch {
    return blankState();
  }
  if (!isRecord(parsed)) return blankState();
  const state = blankState();
  if (typeof parsed.addonId === 'string') state.addonId = parsed.addonId;
  if (typeof parsed.publisher === 'string') state.publisher = parsed.publisher;
  if (Array.isArray(parsed.answers)) state.answers = parsed.answers as PageState['answers'];
  state.accepted = parsed.accepted === true;
  state.built = parsed.built === true;
  state.scaffolded = parsed.scaffolded === true;
  state.shipReady = parsed.shipReady === true;
  if (typeof parsed.note === 'string') state.note = parsed.note;
  if (Array.isArray(parsed.added)) {
    state.added = parsed.added.filter((item): item is string => typeof item === 'string');
  }
  if (Array.isArray(parsed.checks)) state.checks = parsed.checks as PageState['checks'];
  if (typeof parsed.instance === 'string') state.instance = parsed.instance;
  if (typeof parsed.keyPath === 'string') state.keyPath = parsed.keyPath;
  state.published = parsed.published === true;
  if (parsed.status === 'draft' || parsed.status === 'published' || parsed.status === 'revoked') state.status = parsed.status;
  else state.status = state.published ? 'published' : 'draft';
  if (typeof parsed.step === 'number' && parsed.step >= 0 && parsed.step <= 6) state.step = parsed.step;
  return state;
}

export interface CatalogRow {
  dir: string;
  addonId: string;
  publisher: string;
  status: 'draft' | 'published' | 'revoked';
  instance: string;
  keyPath: string;
}

function catalogFile(): string {
  const override = process.env.KASSIS_ADK_CATALOG;
  if (override && override.trim()) return override;
  return path.join(os.homedir(), '.kassis', 'adk-ui-catalog.json');
}

export function listAddons(): CatalogRow[] {
  return catalogRows();
}

const idleDir = (): string => path.resolve(path.join(os.tmpdir(), 'kassis-adk-ui-idle'));

function keepAddon(rows: Map<string, CatalogRow>, row: CatalogRow, root: string): void {
  if (!row.addonId || path.resolve(row.dir) === idleDir()) return;
  const current = rows.get(row.addonId);
  if (!current || (inside(root, row.dir) && !inside(root, current.dir))) rows.set(row.addonId, row);
}

export function workspaceAddons(root: string, currentDir: string, current: PageState): CatalogRow[] {
  const rows = new Map<string, CatalogRow>();
  for (const row of catalogRows()) {
    if (fs.existsSync(row.dir)) keepAddon(rows, row, root);
  }
  if (fs.existsSync(root)) {
    for (const name of fs.readdirSync(root)) {
      const dir = path.join(root, name);
      if (!fs.existsSync(path.join(dir, '.kassis', 'adk-ui.json'))) continue;
      const loaded = loadState(path.join(dir, '.kassis', 'adk-ui.json'));
      keepAddon(rows, {
        dir,
        addonId: loaded.addonId || name,
        publisher: loaded.publisher,
        status: loaded.status,
        instance: loaded.instance,
        keyPath: loaded.keyPath,
      }, root);
    }
  }
  if (current.addonId) {
    keepAddon(rows, {
      dir: currentDir,
      addonId: current.addonId,
      publisher: current.publisher,
      status: current.status,
      instance: current.instance,
      keyPath: current.keyPath,
    }, root);
  }
  return [...rows.values()];
}

function catalogRows(): CatalogRow[] {
  const file = catalogFile();
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
    if (!isRecord(parsed) || !Array.isArray(parsed.addons)) return [];
    return parsed.addons.flatMap((item) => {
      if (!isRecord(item) || typeof item.dir !== 'string' || typeof item.addonId !== 'string') return [];
      const status = item.status === 'published' || item.status === 'revoked' || item.status === 'draft'
        ? item.status
        : item.published === true ? 'published' : 'draft';
      return [{
        dir: item.dir,
        addonId: item.addonId,
        publisher: typeof item.publisher === 'string' ? item.publisher : 'kassis',
        status,
        instance: typeof item.instance === 'string' ? item.instance : '',
        keyPath: typeof item.keyPath === 'string' ? item.keyPath : '',
      }];
    });
  } catch {
    return [];
  }
}

function applyCatalog(state: PageState, dir: string): void {
  const row = catalogRows().find((item) => path.resolve(item.dir) === path.resolve(dir));
  if (!row || !row.addonId) return;
  state.addonId = row.addonId;
  state.publisher = row.publisher;
  state.status = row.status;
  state.published = row.status === 'published';
  state.instance = typeof row.instance === 'string' ? row.instance : '';
  state.keyPath = typeof row.keyPath === 'string' ? row.keyPath : '';
}

export function forgetAddon(dir: string): void {
  const file = catalogFile();
  const resolved = path.resolve(dir);
  const rows = catalogRows().filter((row) => path.resolve(row.dir) !== resolved);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify({ addons: rows }, null, 2)}\n`);
}

export function rememberAddon(dir: string, state: PageState): void {
  if (!state.addonId) return;
  const file = catalogFile();
  const resolved = path.resolve(dir);
  if (resolved === idleDir()) return;
  const rows = catalogRows().filter((row) => path.resolve(row.dir) !== resolved && path.resolve(row.dir) !== idleDir() && row.addonId !== state.addonId);
  rows.push({
    dir: resolved,
    addonId: state.addonId,
    publisher: state.publisher,
    status: state.status,
    instance: state.instance,
    keyPath: state.keyPath,
  });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify({ addons: rows }, null, 2)}\n`);
}

export function readDoc(dir: string, name: string): string {
  const file = path.join(dir, name);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

export function phaseOf(state: PageState, session: AdkSession, confirmed: boolean, dir: string): string {
  if (state.built) return 'built';
  if (state.accepted) return 'accepted';
  if (session.pending) return 'waiting';
  if (readDoc(dir, 'REQUIREMENTS.md') && readDoc(dir, 'PLAN.md')) return 'drafted';
  if (confirmed) return 'ordered';
  return 'intake';
}

export function httpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function readAgent(file: string): AgentConfig | null {
  if (!fs.existsSync(file)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
  } catch {
    return null;
  }
  if (!isRecord(parsed) || typeof parsed.endpoint !== 'string' || typeof parsed.key !== 'string') return null;
  const endpoint = httpUrl(parsed.endpoint);
  if (!endpoint || !parsed.key) return null;
  return { endpoint, key: parsed.key, model: typeof parsed.model === 'string' ? parsed.model : 'addon-agent' };
}

export function writeAgent(file: string, config: AgentConfig): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(config)}\n`, { mode: 0o600 });
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    // Windows may refuse the mode bit. The file still stays outside the addon folder.
  }
}

export function readBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > 32 * 1024 * 1024) {
        reject(new Error('Request is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(text) as unknown);
      } catch {
        reject(new Error('JSON body is not valid'));
      }
    });
    req.on('error', reject);
  });
}

export { PAGE_HTML } from './pageHtml.ts';
