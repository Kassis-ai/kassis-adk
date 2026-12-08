/** List actions that are not the wizard: unpublish, set to draft, and delete a draft folder. */
import fs from 'node:fs';
import path from 'node:path';
import { beginIdle, beginOpenAddon } from './newAddon.ts';
import { forgetAddon, loadState, rememberAddon, workspaceAddons } from './projectState.ts';
import { AdkSession, type PageState } from './session.ts';
import { readAddonsRoot } from './settings.ts';
import { unpublishAddon } from './shipActions.ts';
import type { AdkUiHost } from './types.ts';
import type { AgentConfig } from './projectState.ts';

export interface ListLive {
  dir: string;
  stateFile: string;
  state: PageState;
  session: AdkSession;
  agent: AgentConfig | null;
}

interface ListDeps {
  host: AdkUiHost;
  fetchImpl: typeof fetch;
  save: () => void;
  view: () => object;
}

function stateFile(dir: string): string {
  return path.join(dir, '.kassis', 'adk-ui.json');
}

function ownedState(dir: string, live: ListLive): PageState | null {
  if (!fs.existsSync(stateFile(dir))) return null;
  return path.resolve(live.dir) === dir ? live.state : loadState(stateFile(dir));
}

function keep(dir: string, state: PageState, live: ListLive, deps: ListDeps): void {
  if (path.resolve(live.dir) === dir) deps.save();
  else {
    fs.mkdirSync(path.dirname(stateFile(dir)), { recursive: true });
    fs.writeFileSync(stateFile(dir), `${JSON.stringify(state, null, 2)}\n`);
    rememberAddon(dir, state);
  }
}

function retarget(live: ListLive, deps: ListDeps): void {
  const next = workspaceAddons(readAddonsRoot(), live.dir, live.state).find((row) => path.resolve(row.dir) !== path.resolve(live.dir));
  const opened = next
    ? beginOpenAddon(next.dir, deps.host, deps.fetchImpl, () => live.agent)
    : beginIdle(deps.host, deps.fetchImpl, () => live.agent);
  if (!opened.ok) return;
  live.dir = opened.dir;
  live.stateFile = opened.stateFile;
  live.state = opened.state;
  live.session = opened.session;
  deps.save();
}

export async function handleAddonList(
  pathname: string,
  body: Record<string, unknown>,
  live: ListLive,
  deps: ListDeps,
  sent: (status: number, payload: unknown) => void
): Promise<boolean> {
  if (pathname !== '/api/addon/draft' && pathname !== '/api/addon/delete' && pathname !== '/api/addon/revoke') return false;
  const dir = typeof body.dir === 'string' ? path.resolve(body.dir) : '';
  const state = ownedState(dir, live);
  if (!dir || !state?.addonId) {
    if (pathname === '/api/addon/delete') {
      sent(200, deps.view());
      return true;
    }
    sent(404, { error: 'That addon folder was not found' });
    return true;
  }
  if (pathname === '/api/addon/draft') {
    if (state.published || state.status === 'published') {
      state.published = true;
      const stopped = await unpublishAddon(state, dir, body, deps.host);
      if (stopped.status !== 200) {
        sent(stopped.status, { error: state.error || stopped.error || 'Unpublish failed' });
        return true;
      }
    }
    state.status = 'draft';
    state.published = false;
    state.error = '';
    state.note = 'Set to draft';
    keep(dir, state, live, deps);
    sent(200, deps.view());
    return true;
  }
  if (pathname === '/api/addon/revoke') {
    const result = await unpublishAddon(state, dir, {}, deps.host);
    if (result.status !== 200) {
      sent(result.status, { error: state.error || result.error || 'Unpublish failed' });
      return true;
    }
    keep(dir, state, live, deps);
    sent(200, deps.view());
    return true;
  }
  if (state.status !== 'draft') {
    sent(409, { error: 'Only a draft addon can be deleted' });
    return true;
  }
  const root = path.resolve(readAddonsRoot());
  if (dir === root || dir === path.parse(dir).root) {
    sent(400, { error: 'That folder cannot be deleted' });
    return true;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  forgetAddon(dir);
  if (path.resolve(live.dir) === dir) retarget(live, deps);
  sent(200, deps.view());
  return true;
}
