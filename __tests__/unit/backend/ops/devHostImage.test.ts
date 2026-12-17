import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DEVHOST_IMAGE } from '../../../../packages/addon-cli/src/kit/engine/devHostImage.mjs';
import { devhostImage, whenDevhostPublished } from '../../../../scripts/adk-clean-room-devhost.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

describe('dev host image', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([401, 403, 404])('rejects HTTP %s in live runs but permits package-only checks', async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status }))
    );
    await expect(whenDevhostPublished(true)).rejects.toThrow(`GHCR HTTP ${status}`);
    await expect(whenDevhostPublished(false)).resolves.toMatchObject({
      published: false,
    });
  });

  it('does not hide registry failures as a missing image', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 503 }))
    );
    await expect(whenDevhostPublished(false)).rejects.toThrow('GHCR HTTP 503');
  });

  it('only uses the anonymous pull token for the manifest request', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ token: 'pull' }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', request);
    await expect(whenDevhostPublished(true)).resolves.toMatchObject({
      published: true,
    });
    expect(request.mock.calls[0]).toEqual([expect.stringContaining('https://ghcr.io/token?')]);
    expect(request.mock.calls[1]?.[1].headers.authorization).toBe('Bearer pull');
  });

  it('uses one latest tag for the CLI and the clean room', () => {
    expect(DEFAULT_DEVHOST_IMAGE).toBe('ghcr.io/kassis-ai/kassis-devhost:latest');
    const source = fs.readFileSync(path.join(repoRoot, 'packages/addon-cli/src/kit/devHost.ts'), 'utf8');
    expect(source).toContain("from './engine/devHostImage.mjs'");
    expect(source).not.toContain('kassis-devhost:v1.0.0');
    const previous = process.env.KASSIS_DEVHOST_IMAGE;
    delete process.env.KASSIS_DEVHOST_IMAGE;
    try {
      expect(devhostImage()).toBe(DEFAULT_DEVHOST_IMAGE);
    } finally {
      if (previous === undefined) delete process.env.KASSIS_DEVHOST_IMAGE;
      else process.env.KASSIS_DEVHOST_IMAGE = previous;
    }
  });
});
