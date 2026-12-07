import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  KIT_VERSION_TOKEN,
  kitDependencyRange,
  kitGroupVersion,
  pinKitDependencies,
} from '../../../../packages/addon-cli/src/kit/engine/kitVersion.mjs';

describe('kit version pin', () => {
  it('reads the fixed-group version from @kassis/addon-sdk', () => {
    const version = kitGroupVersion();
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
    expect(kitDependencyRange(version)).toBe(`^${version}`);
  });

  it('replaces the template token and leaves file specs alone', () => {
    const source = JSON.stringify(
      {
        dependencies: {
          '@kassis/addon-api': `^${KIT_VERSION_TOKEN}`,
          '@kassis/addon-sdk': 'file:../addon-sdk',
          leftpad: '1.0.0',
        },
      },
      null,
      2
    );
    const pinned = JSON.parse(pinKitDependencies(source, '0.2.0'));
    expect(pinned.dependencies['@kassis/addon-api']).toBe('^0.2.0');
    expect(pinned.dependencies['@kassis/addon-sdk']).toBe('file:../addon-sdk');
    expect(pinned.dependencies.leftpad).toBe('1.0.0');
  });

  it('pins a next snapshot as an exact version', () => {
    const snapshot = '0.2.0-next-abcdef123456';
    expect(kitDependencyRange(snapshot)).toBe(snapshot);
    const source = JSON.stringify({
      dependencies: { '@kassis/addon-api': `^${KIT_VERSION_TOKEN}` },
    });
    const pinned = JSON.parse(pinKitDependencies(source, snapshot));
    expect(pinned.dependencies['@kassis/addon-api']).toBe(snapshot);
  });

  it('reads the version from a packed CLI package, not a parent folder', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-version-'));
    const lib = path.join(root, 'node_modules', '@kassis', 'addon-cli', 'lib');
    fs.mkdirSync(lib, { recursive: true });
    fs.writeFileSync(path.join(lib, 'kassis-addon.mjs'), '');
    fs.writeFileSync(
      path.join(root, 'node_modules', '@kassis', 'addon-cli', 'package.json'),
      JSON.stringify({ name: '@kassis/addon-cli', version: '9.9.9' })
    );
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'client', version: '1.0.0' }));
    const version = kitGroupVersion(pathToFileURL(path.join(lib, 'kassis-addon.mjs')).href);
    expect(version).toBe('9.9.9');
  });
});
