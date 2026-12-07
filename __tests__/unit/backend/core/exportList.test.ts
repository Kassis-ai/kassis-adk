import { describe, expect, it } from 'vitest';
import {
  namedExports,
  starExportSpecifiers,
} from '../../../../packages/addon-testkit/src/conformance/exportList.mjs';

describe('import-map export list', () => {
  it('follows a minified export-star shim', () => {
    const source = 'export*from"/js/runtime-host-index.js";';
    expect(starExportSpecifiers(source)).toEqual(['/js/runtime-host-index.js']);
    expect(namedExports(source)).toEqual([]);
  });

  it('reads export names from a minified clause', () => {
    expect(namedExports('export{Button as Button,Card as Card};')).toEqual(['Button', 'Card']);
  });

  it('keeps a spaced export-star shim', () => {
    expect(starExportSpecifiers('export * from "/js/runtime-host-index.js";')).toEqual([
      '/js/runtime-host-index.js',
    ]);
  });
});
