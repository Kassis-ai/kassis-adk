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
});
