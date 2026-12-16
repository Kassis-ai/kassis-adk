import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { checkAddonImports } from '../../../../../packages/addon-testkit/src/checkAddonImports.mjs';

const tempDirs: string[] = [];

/** A throwaway addon folder with the given files and a package.json declaring `react`. */
function tempAddon(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-addon-imports-'));
  tempDirs.push(root);
  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'fixture', peerDependencies: { react: '^19.0.0' } })
  );
  for (const [rel, source] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), source);
  }
  return root;
}

function codes(root: string): string[] {
  return checkAddonImports(root).map((issue) => `${issue.code} ${issue.specifier}`);
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('checkAddonImports', () => {
  it('ignores the word import in template text after an interpolation', () => {
    const root = tempAddon({
      'frontend/api.ts': [
        "import React from 'react';",
        'export const post = (base: string, id: string) =>',
        '  fetch(`${base}/lists/${id}/import-csv`, { method: "POST" });',
        'export const bulk = (base: string) => fetch(`${base}/bulk-import`, {});',
      ].join('\n'),
    });
    expect(codes(root)).toEqual([]);
  });

  it('ignores the word import in JSX text and attributes', () => {
    const root = tempAddon({
      'frontend/Editor.tsx': [
        "import React from 'react';",
        'export const Editor = () => (',
        '  <p className="grid md:grid-cols-3 gap-3">Values you type or import here are kept.</p>',
        ');',
      ].join('\n'),
    });
    expect(codes(root)).toEqual([]);
  });

  it('still reports every real import form in TypeScript', () => {
    const root = tempAddon({
      'frontend/all.tsx': [
        "import a from '@/static';",
        "import type { B } from '@/typeOnly';",
        "export { c } from '@/exportFrom';",
        "export * from '@/exportStar';",
        "import d = require('@/importEquals');",
        "type E = import('@/importType').E;",
        "const f = import('@/dynamic');",
        "const g = require('@/required');",
        'const h = `pre ${import("@/inInterpolation")}`;',
        'export { a, d, f, g, h };',
        'export type { B, E };',
      ].join('\n'),
    });
    expect(codes(root)).toEqual([
      'KADK-201 @/static',
      'KADK-201 @/typeOnly',
      'KADK-201 @/exportFrom',
      'KADK-201 @/exportStar',
      'KADK-201 @/importEquals',
      'KADK-201 @/importType',
      'KADK-201 @/dynamic',
      'KADK-201 @/required',
      'KADK-201 @/inInterpolation',
    ]);
  });

  it('finds a dynamic import after await and an import further down the file', () => {
    const root = tempAddon({
      'frontend/late.ts': [
        'export const helper = (rows: string[]) => rows.reduce((acc, row) => `${acc}${row}`, "");',
        "import { late } from '@/late';",
        'export async function load() {',
        "  const { analyze } = await import('@/afterAwait');",
        '  return [late, analyze];',
        '}',
      ].join('\n'),
    });
    expect(codes(root)).toEqual(['KADK-201 @/late', 'KADK-201 @/afterAwait']);
  });

  it('reports require() in JavaScript but not require text in a template', () => {
    const root = tempAddon({
      'src/server.js': [
        "const x = require('@/required');",
        'const note = `${x} needs require("@/notAnImport")`;',
        'module.exports = { note };',
      ].join('\n'),
    });
    expect(codes(root)).toEqual(['KADK-201 @/required']);
  });

  it('reports the line of the specifier', () => {
    const root = tempAddon({
      'frontend/lines.ts': ['// first line', '', "import x from 'undeclared-pkg';", 'export { x };'].join(
        '\n'
      ),
    });
    expect(checkAddonImports(root)).toEqual([
      expect.objectContaining({ code: 'KADK-205', file: 'frontend/lines.ts', line: 3 }),
    ]);
  });
});
