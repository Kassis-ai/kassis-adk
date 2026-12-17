import http from 'node:http';
import { describe, expect, it } from 'vitest';
import { assertClientOnDevhost, importMapFromHtml } from '../../../../scripts/adk-clean-room-journey.mjs';

/**
 * @param {boolean} forwardMcp
 */
function startHost(forwardMcp: boolean): Promise<{ url: string; close: () => Promise<void> }> {
  const html = `<!doctype html><script type="importmap">${JSON.stringify({
    imports: {
      '@kassis/host-sdk': '/host-sdk/index.js',
      'acme-widget': '/addons-ui/acme-widget/index.js',
    },
  })}</script>`;
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname === '/api/v1/addons/acme-widget/health') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(html);
      return;
    }
    if (url.pathname === '/host-sdk/index.js' || url.pathname === '/addons-ui/acme-widget/index.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end('export {}\n');
      return;
    }
    if (url.pathname === '/api/v1/addons/acme-widget/_mcp/acme-widget.ping') {
      res.writeHead(forwardMcp ? 200 : 404);
      res.end(forwardMcp ? JSON.stringify({ data: { ok: true, tool: 'acme-widget.ping' } }) : 'missing');
      return;
    }
    res.writeHead(404);
    res.end('missing');
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = address && typeof address === 'object' ? address.port : 0;
      resolve({
        url: `http://127.0.0.1:${port}`,
        close: () =>
          new Promise((done, reject) => {
            server.close((error) => (error ? reject(error) : done()));
          }),
      });
    });
  });
}

describe('dev host client journey', () => {
  it('reads an import map', () => {
    const map = importMapFromHtml(
      '<script type="importmap">{"imports":{"@kassis/host-sdk":"/host-sdk/index.js"}}</script>'
    );
    expect(map?.['@kassis/host-sdk']).toBe('/host-sdk/index.js');
  });

  it('accepts health, the UI module, and a forwarded MCP tool', async () => {
    const host = await startHost(true);
    try {
      await expect(assertClientOnDevhost(host.url, 'acme-widget')).resolves.toBeUndefined();
    } finally {
      await host.close();
    }
  });

  it('fails when the MCP tool is not forwarded', async () => {
    const host = await startHost(false);
    try {
      await expect(assertClientOnDevhost(host.url, 'acme-widget')).rejects.toThrow(/not forwarded/);
    } finally {
      await host.close();
    }
  });
});
