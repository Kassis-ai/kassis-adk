import http from 'node:http';
import { createRequire } from 'node:module';

import { browserExternals } from './browserExternals.mjs';
import { contractSymbols } from './contractSymbols.mjs';
import { answerIsolationProbes } from './isolation/fakeHostAnswers.test-support.mjs';
import { ISOLATION_PROBE_PATH } from './isolation/probes.mjs';
import { runHostConformance } from './runHostConformance.mjs';
import { hostSlotIds } from './ui-registration/hostSlots.mjs';
import { widgetLayoutHintKeys } from './ui-registration/widgetContract.mjs';

const require = createRequire(import.meta.url);
const tierMatrix = require('@kassis/addon-sdk/tier-matrix.json');

/**
 * @param {{ hostApi?: string, dropImport?: string, productionShim?: boolean, mangleExports?: boolean, widgets?: unknown }} [options]
 */
function startFakeHost(options = {}) {
  const externals = { ...browserExternals() };
  if (options.dropImport) delete externals[options.dropImport];
  const html = `<!doctype html><script type="importmap">${JSON.stringify({ imports: externals })}</script>`;
  const catalog = {
    facades: tierMatrix.methods.map((row) => ({
      method: row.method,
      permission: row.permission,
      tier1: row.tier1,
      tier2: row.tier2,
    })),
    capabilities: [],
    events: [{ name: 'case.updated', schema: { type: 'object' } }],
    slots: hostSlotIds,
    deepLinks: [],
    sources: [],
    reservedPermissionNamespaces: ['system'],
    widgets:
      'widgets' in options ? options.widgets : { layoutHints: widgetLayoutHintKeys, domains: true },
  };
  const moduleText = (specifier) => {
    const names = contractSymbols()
      .filter((symbol) => symbol.runtime && symbol.module === specifier)
      .map((symbol) => symbol.name);
    return `export { ${names.join(', ')} };\n`;
  };
  const minifiedChunk = (specifier, mangled) => {
    if (mangled) return 'export{a as a};\n/* Button */\n';
    const names = contractSymbols()
      .filter((symbol) => symbol.runtime && symbol.module === specifier)
      .map((symbol) => `${symbol.name} as ${symbol.name}`);
    return `export{${names.join(',')}};\n`;
  };
  const server = http.createServer(async (req, res) => {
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
    if (url.pathname === ISOLATION_PROBE_PATH) {
      const status = authed ? 200 : 401;
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(authed ? JSON.stringify(await answerIsolationProbes(req)) : 'unauthorized');
      return;
    }
    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(html);
      return;
    }
    const hostChunk = `/${'js'}/runtime-host-index.js`;
    const uiChunk = `/${'js'}/runtime-host-addon-ui.js`;
    const fromWord = 'fr' + 'om';
    const starFrom = (spec) => `export * ${fromWord} ${JSON.stringify(spec)};\n`;
    if (options.productionShim && url.pathname === '/host-sdk/index.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(starFrom(hostChunk));
      return;
    }
    if (options.productionShim && url.pathname === '/host-sdk/addon-ui.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(starFrom(uiChunk));
      return;
    }
    if (options.productionShim && url.pathname === hostChunk) {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(minifiedChunk('@kassis/host-sdk', options.mangleExports === true));
      return;
    }
    if (options.productionShim && url.pathname === uiChunk) {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(minifiedChunk('@kassis/addon-ui', false));
      return;
    }
    if (url.pathname === '/host-sdk/index.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(moduleText('@kassis/host-sdk'));
      return;
    }
    if (url.pathname === '/host-sdk/addon-ui.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(moduleText('@kassis/addon-ui'));
      return;
    }
    const specifier = Object.entries(browserExternals()).find(([, target]) => target === url.pathname)?.[0];
    res.writeHead(specifier ? 200 : 404, { 'content-type': 'text/javascript' });
    res.end(specifier ? moduleText(specifier) : 'missing');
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
      const ids = report.cases.map((row) => row.id);
      for (const id of [
        'host-api.accept',
        'host-api.refuse',
        'import-map',
        'routes.one',
        'events.one',
        'mcp.tool',
        'permissions.deny',
        'routes.methods',
        'jobs.methods',
        'tables.methods',
        'events.schemas',
        'permissions.facades',
        'permissions.namespaces',
        'mcp.anonymous',
        'mcp.answered',
        'ui-registration.slots',
        'ui-registration.widget-layout',
        'isolation.anonymous',
        'isolation.mode',
        'isolation.read-access-write',
        'isolation.non-owned-ddl',
        'isolation.undeclared-host-service',
        'isolation.declared-access',
        'approvals.register',
        'approvals.engine-only',
      ]) {
        expect(ids).toContain(id);
      }
      for (const symbol of contractSymbols()) {
        expect(ids).toContain(`${symbol.area}.${symbol.name}`);
      }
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

  it('reads runtime names from the production import-map export list', async () => {
    const host = await startFakeHost({ productionShim: true });
    try {
      const report = await runHostConformance({ baseUrl: host.baseUrl, token: 'test-token' });
      expect(report.ok).toBe(true);
      const button = report.cases.find((row) => row.id === 'ui-registration.Button');
      expect(button?.status).toBe('ok');
      expect(button?.detail).toContain('export list');
    } finally {
      await host.close();
    }
  });

  it('does not treat a minified comment as a ui-registration export', async () => {
    const host = await startFakeHost({ productionShim: true, mangleExports: true });
    try {
      const report = await runHostConformance({ baseUrl: host.baseUrl, token: 'test-token' });
      const button = report.cases.find((row) => row.id === 'ui-registration.Button');
      expect(button?.status).toBe('fail');
      expect(button?.detail).toContain('export list');
    } finally {
      await host.close();
    }
  });

  it('fails when the catalog does not advertise every widget layout hint and domains', async () => {
    const host = await startFakeHost({ widgets: { layoutHints: ['defaultSpan'], domains: false } });
    try {
      const report = await runHostConformance({ baseUrl: host.baseUrl, token: 'test-token' });
      const row = report.cases.find((item) => item.id === 'ui-registration.widget-layout');
      expect(row?.status).toBe('fail');
      expect(row?.detail).toContain('aspectRatio');
      expect(row?.detail).toContain('widgets.domains');
      expect(report.ok).toBe(false);
    } finally {
      await host.close();
    }
  });
});
