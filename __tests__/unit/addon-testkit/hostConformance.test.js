import { describe, expect, it } from 'vitest';
import { loadBrowserExternals } from '../../../packages/addon-testkit/src/conformance/browserExternals.mjs';
import { runHostConformance } from '../../../packages/addon-testkit/src/conformance/runHostConformance.mjs';

/**
 * @typedef {object} FakeReply
 * @property {number} status
 * @property {string} body
 * @property {string} [throwMessage]
 */

const EXTERNALS = { react: '/vendor/react.js' };

/**
 * @param {Record<string, FakeReply>} routes
 */
function fakeFetch(routes) {
  return async (input, init) => {
    const url = new URL(input);
    const authed =
      typeof init.headers.Authorization === 'string' && init.headers.Authorization.length > 0;
    const key = `${init.method} ${url.pathname} ${authed ? 'auth' : 'anon'}`;
    const hit = routes[key];
    if (!hit) return { status: 404, text: async () => '' };
    if (hit.throwMessage) throw new Error(hit.throwMessage);
    return { status: hit.status, text: async () => hit.body };
  };
}

/**
 * @param {string} hostApi
 * @param {string} [html]
 * @returns {Record<string, FakeReply>}
 */
function pages(hostApi, html) {
  const importMap =
    html ??
    `<!doctype html><script type="importmap">${JSON.stringify({ imports: EXTERNALS })}</script>`;
  return {
    'GET /api/v1/adk/version anon': { status: 200, body: JSON.stringify({ hostApi }) },
    'GET /api/v1/addons/ui-catalog anon': {
      status: 200,
      body: JSON.stringify({ success: true, addons: [] }),
    },
    'POST /api/v1/addons/acme-swift-approval/_mcp/acme-swift-approval.list_pending auth': {
      status: 200,
      body: '{"messages":[]}',
    },
    'GET /api/v1/adk/catalog auth': {
      status: 200,
      body: JSON.stringify({ events: [{ name: 'case.updated', schema: { type: 'object' } }] }),
    },
    'GET /api/v1/adk/catalog anon': { status: 401, body: '{"error":"unauthorized"}' },
    'GET / anon': { status: 200, body: importMap },
  };
}

/**
 * @param {ReadonlyArray<{ id: string, status: string }>} cases
 * @param {string} id
 */
function statusOf(cases, id) {
  const found = cases.find((item) => item.id === id);
  if (!found) throw new Error(`missing case ${id}`);
  return found.status;
}

describe('runHostConformance', () => {
  it('reads browser external names from addon-sdk', () => {
    const names = loadBrowserExternals();
    expect(names).not.toBeNull();
    expect(names?.react).toBe('/vendor/react.js');
    expect(names?.['@kassis/addon-ui']).toBe('/host-sdk/addon-ui.js');
  });

  it('accepts ^1.0.0 and refuses ^9.0.0 when the host is 1.0.0', async () => {
    const result = await runHostConformance({
      baseUrl: 'http://localhost',
      token: 'admin-token',
      fetchImpl: fakeFetch(pages('1.0.0')),
      externals: EXTERNALS,
    });
    expect(result.exitCode).toBe(0);
    expect(result.ok).toBe(true);
    expect(result.cases.map((item) => item.id)).toEqual([
      'host-api-accept',
      'host-api-refuse',
      'route',
      'mcp-tool',
      'event',
      'permission-denial',
      'import-map',
    ]);
    expect(result.cases[0]?.reason).toContain('accepts manifest hostApi ^1.0.0');
    expect(result.cases[1]?.reason).toContain('refuses manifest hostApi ^9.0.0');
  });

  it('fails accept and refuse when the host is 9.0.0 and still runs the other cases', async () => {
    const result = await runHostConformance({
      baseUrl: 'http://localhost/',
      token: 'admin-token',
      fetchImpl: fakeFetch(pages('9.0.0')),
      externals: EXTERNALS,
    });
    expect(result.exitCode).toBe(1);
    expect(result.ok).toBe(false);
    expect(statusOf(result.cases, 'host-api-accept')).toBe('fail');
    expect(statusOf(result.cases, 'host-api-refuse')).toBe('fail');
    expect(result.cases.find((item) => item.id === 'host-api-accept')?.reason).toContain('9.0.0');
    expect(result.cases.find((item) => item.id === 'host-api-refuse')?.reason).toContain('^9.0.0');
    expect(statusOf(result.cases, 'route')).toBe('pass');
    expect(statusOf(result.cases, 'mcp-tool')).toBe('pass');
    expect(statusOf(result.cases, 'event')).toBe('pass');
    expect(statusOf(result.cases, 'permission-denial')).toBe('pass');
    expect(statusOf(result.cases, 'import-map')).toBe('pass');
  });

  it('records a thrown version request and continues', async () => {
    const routes = pages('1.0.0');
    routes['GET /api/v1/adk/version anon'] = { status: 0, body: '', throwMessage: 'socket hang up' };
    const result = await runHostConformance({
      baseUrl: 'http://localhost',
      token: 'admin-token',
      fetchImpl: fakeFetch(routes),
      externals: EXTERNALS,
    });
    expect(result.cases).toHaveLength(7);
    expect(result.exitCode).toBe(1);
    expect(result.cases[0]?.reason).toContain('socket hang up');
    expect(result.cases[1]?.reason).toContain('socket hang up');
    expect(statusOf(result.cases, 'route')).toBe('pass');
  });

  it('fails the import map when a browser external name is missing and still accepts hostApi', async () => {
    const html = '<!doctype html><script type="importmap">{"imports":{}}</script>';
    const result = await runHostConformance({
      baseUrl: 'http://localhost',
      token: 'admin-token',
      fetchImpl: fakeFetch(pages('1.0.0', html)),
      externals: EXTERNALS,
    });
    expect(statusOf(result.cases, 'host-api-accept')).toBe('pass');
    expect(statusOf(result.cases, 'import-map')).toBe('fail');
    expect(result.cases.find((item) => item.id === 'import-map')?.reason).toContain('react');
  });
});
