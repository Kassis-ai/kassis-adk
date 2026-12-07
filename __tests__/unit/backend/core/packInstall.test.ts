import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PUBLIC_PACKAGE_NAMES } from '../../../../tools/adk/airgap-bundle.mjs';
import {
  fileSpec,
  installClosure,
  localInstallManifest,
  pinFileSpecs,
} from '../../../../tools/adk/pack-install.mjs';

const repo = path.resolve(import.meta.dirname, '../../../..');

describe('packed workspace install', () => {
  it('includes fixed-group dependencies of the public packages', () => {
    const names = installClosure(repo, PUBLIC_PACKAGE_NAMES).map((pkg) => pkg.name);
    expect(names).toEqual(
      expect.arrayContaining([...PUBLIC_PACKAGE_NAMES, '@kassis/adk-protocol'])
    );
    expect(names).not.toContain('@kassis/mcp-contract');
    expect(names).not.toContain('@kassis/adk-core');
    expect(names.indexOf('@kassis/addon-api')).toBeLessThan(names.indexOf('@kassis/adk-protocol'));
    expect(names.indexOf('@kassis/adk-protocol')).toBeLessThan(names.indexOf('@kassis/addon-cli'));
  });

  it('pins every packed @kassis package to its tarball', () => {
    const protocol = fileSpec('/tmp/protocol.tgz');
    const cli = fileSpec('/tmp/cli.tgz');
    const manifest = localInstallManifest(
      [
        { name: '@kassis/adk-protocol', file: '/tmp/protocol.tgz' },
        { name: '@kassis/addon-cli', file: '/tmp/cli.tgz' },
      ],
      { ajv: '^8.20.0' }
    );
    expect(manifest.dependencies['@kassis/adk-protocol']).toBe(protocol);
    expect(manifest.dependencies.ajv).toBe('^8.20.0');
    expect(manifest.overrides['@kassis/adk-protocol']).toBe(protocol);
    expect(manifest.overrides['@kassis/addon-cli']).toBe(cli);
    expect(manifest.overrides).not.toHaveProperty('ajv');

    const addon: {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
      overrides?: Record<string, string>;
    } = {
      dependencies: { '@kassis/addon-api': '^0.3.0' },
      devDependencies: { '@kassis/addon-cli': '^0.3.0' },
    };
    pinFileSpecs(addon, {
      '@kassis/addon-api': protocol,
      '@kassis/addon-cli': cli,
      '@kassis/adk-protocol': protocol,
    });
    expect(addon.dependencies['@kassis/addon-api']).toBe(protocol);
    expect(addon.dependencies['@kassis/adk-protocol']).toBe(protocol);
    expect(addon.devDependencies['@kassis/addon-cli']).toBe(cli);
    expect(addon.overrides?.['@kassis/adk-protocol']).toBe(protocol);
  });

  it('wires the clean room and the air-gap bundle through the local install', () => {
    const bundle = fs.readFileSync(path.join(repo, 'tools/adk/airgap-bundle.mjs'), 'utf8');
    const room = fs.readFileSync(path.join(repo, 'scripts/adk-clean-room.mjs'), 'utf8');
    const installed = fs.readFileSync(
      path.join(repo, '__tests__/unit/backend/core/adkInstalledCli.test.ts'),
      'utf8'
    );
    expect(bundle).toContain('appendWorkspaceTarballs');
    expect(bundle).toContain('installLocalTarballs');
    expect(bundle).toContain("'react@^19.3.1'");
    expect(room).toContain('installLocalTarballs');
    expect(room).toContain('pinFileSpecs');
    expect(installed).toContain('installLocalTarballs');
    expect(installed).toContain('127.0.0.1:9');
  });
});
