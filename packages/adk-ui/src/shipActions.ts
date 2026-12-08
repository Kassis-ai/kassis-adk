/** Ship and unpublish for the local page. The agent cannot call either. */
import type { PageState } from './session.ts';
import type { AdkUiHost, UiResult } from './types.ts';

export function storeChecks(state: PageState, result: UiResult): void {
  const checks = Array.isArray(result.data.checks) ? result.data.checks.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const row = item as { command?: unknown; ok?: unknown; issues?: unknown };
    if (typeof row.command !== 'string' || typeof row.ok !== 'boolean') return [];
    const issues = Array.isArray(row.issues) ? row.issues.flatMap((issue) => {
      if (!issue || typeof issue !== 'object' || Array.isArray(issue)) return [];
      const entry = issue as { code?: unknown; message?: unknown };
      if (typeof entry.code !== 'string' || typeof entry.message !== 'string') return [];
      return [{ code: entry.code, message: entry.message }];
    }) : [];
    return [{ command: row.command, ok: row.ok, issues }];
  }) : [];
  if (checks.length > 0) state.checks = checks;
  state.shipReady = result.data.shipReady === true;
  state.error = '';
}

export async function shipAddon(
  state: PageState,
  dir: string,
  body: Record<string, unknown>,
  host: AdkUiHost
): Promise<{ status: number; error: string }> {
  if (!state.shipReady) {
    return { status: 409, error: 'Ship stays off until the package checks are green' };
  }
  const key = typeof body.key === 'string' ? body.key : '';
  const instance = typeof body.instance === 'string' ? body.instance : '';
  state.instance = instance.trim();
  state.keyPath = key.trim();
  const result = await host.ship(dir, key, instance);
  state.published = result.ok;
  if (result.ok) state.status = 'published';
  state.note = result.ok ? 'Shipped' : result.issues[0]?.message ?? 'Ship failed';
  state.error = result.ok ? '' : state.note;
  return { status: result.ok ? 200 : 400, error: '' };
}

export function saveShipConfig(state: PageState, body: Record<string, unknown>): void {
  if (typeof body.instance === 'string') state.instance = body.instance.trim();
  if (typeof body.keyPath === 'string') state.keyPath = body.keyPath.trim();
  if (typeof body.step === 'number' && body.step >= 0 && body.step <= 6) state.step = body.step;
  state.error = '';
}

export async function unpublishAddon(
  state: PageState,
  dir: string,
  body: Record<string, unknown>,
  host: AdkUiHost
): Promise<{ status: number; error: string }> {
  if (!state.published) {
    return { status: 409, error: 'This addon is not published' };
  }
  const instance = typeof body.instance === 'string' ? body.instance.trim() : state.instance;
  state.instance = instance;
  const result = await host.unpublish(dir, instance, state.addonId, state.publisher);
  if (result.ok) {
    state.published = false;
    state.status = 'revoked';
    state.note = 'Unpublished';
    state.error = '';
    return { status: 200, error: '' };
  }
  state.note = result.issues[0]?.message ?? 'Unpublish failed';
  state.error = state.note;
  return { status: 400, error: '' };
}
