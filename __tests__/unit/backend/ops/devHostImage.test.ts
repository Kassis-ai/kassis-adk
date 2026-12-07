import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVHOST_IMAGE } from '../../../../packages/addon-cli/src/kit/engine/devHostImage.mjs';
import { devhostImage } from '../../../../scripts/adk-clean-room-devhost.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

describe('dev host image', () => {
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
