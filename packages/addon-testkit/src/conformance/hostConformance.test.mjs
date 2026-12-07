import http from 'node:http';

import { describe, expect, it } from 'vitest';

import { browserExternals } from './browserExternals.mjs';
import { runHostConformance } from './runHostConformance.mjs';

/**
 * @param {{ hostApi?: string, dropImport?: string }} [options]
 */
function startFakeHost(options = {}) {
  const externals = { ...browserExternals() };
  if (options.dropImport) delete externals[options.dropImport];
  const html = `<!doctype html><script type="importmap">${JSON.stringify({ imports: externals })}</script>`;
  const catalog = {
    facades: [{ method: 'ctx.routes.mount', permission: 'route.permission', tier1: true, tier2: true }],
    capabilities: [],
    events: [{ name: 'case.updated', schema: { type: 'object' } }],
    slots: ['case.info-sections'],
    deepLinks: [],
    sources: [],
    reservedPermissionNamespaces: ['system'],
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const authed = (req.headers.authorization ?? '') === 'Bearer test-token';
    if (url.pathname === '/api/v1/adk/version') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ hostApi: options.hostApi ?? '1.0.0' }));
      return;
    }
    if (url.pathname === '/api/v1/adk/catalog') {
      if (!authed) {
        res.writeHead(401);
        res.end('unauthorized');
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(catalog));
      return;
    }
    if (url.pathname === '/api/v1/addons/acme-swift-approval/_mcp/acme-swift-approval.list_pending') {
      if (!authed) {
        res.writeHead(401);
        res.end('unauthorized');
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(html);
      return;
    }
    const known = Object.values(browserExternals()).includes(url.pathname);
    res.writeHead(known ? 200 : 404, { 'content-type': 'text/javascript' });
    res.end(known ? 'export {}\n' : 'missing');
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = address && typeof address === 'object' ? address.port : 0;
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () =>
          new Promise((done, reject) => {
            server.close((error) => (error ? reject(error) : done()));
          }),
      });
    });
  });
}

describe('runHostConformance', () => {
  it('passes the host contract against a fake host', async () => {
    const host = await startFakeHost();
    try {
      const report = await runHostConformance({ baseUrl: host.baseUrl, token: 'test-token' });
      expect(report.ok).toBe(true);
      expect(report.cases.map((row) => row.id)).toEqual([
        'host-api.accept',
        'host-api.refuse',
        'import-map',
        'routes.one',
        'events.one',
        'mcp.tool',
        'permissions.deny',
      ]);
    } finally {
      await host.close();
    }
  });

  it('fails when the advertised hostApi is outside ^1.0.0', async () => {
    const host = await startFakeHost({ hostApi: '9.0.0' });
    try {
      const report = await runHostConformance({ baseUrl: host.baseUrl, token: 'test-token' });
      const accept = report.cases.find((row) => row.id === 'host-api.accept');
      const refuse = report.cases.find((row) => row.id === 'host-api.refuse');
      expect(accept?.status).toBe('fail');
      expect(refuse?.status).toBe('fail');
      expect(report.ok).toBe(false);
    } finally {
      await host.close();
    }
  });

  it('fails when an import-map name from browser-externals.json is missing', async () => {
    const host = await startFakeHost({ dropImport: '@kassis/addon-ui' });
    try {
      const report = await runHostConformance({ baseUrl: host.baseUrl, token: 'test-token' });
      const row = report.cases.find((item) => item.id === 'import-map');
      expect(row?.status).toBe('fail');
      expect(row?.detail).toContain('@kassis/addon-ui');
    } finally {
      await host.close();
    }
  });
});
