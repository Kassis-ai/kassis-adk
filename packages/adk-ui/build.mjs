/**
 * Compile the loopback server and bundle the browser page.
 * Committed package.json keeps src entries. prepack points the tarball at dist.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pkgRoot, '../..');
const tsc = path.join(repoRoot, 'node_modules/typescript/lib/tsc.js');

const compiled = spawnSync(process.execPath, [tsc, '-p', path.join(pkgRoot, 'tsconfig.json'), '--pretty', 'false'], {
  stdio: 'inherit',
});
if (compiled.status !== 0) process.exit(compiled.status ?? 1);

await esbuild.build({
  absWorkingDir: pkgRoot,
  entryPoints: [path.join(pkgRoot, 'src/page.tsx')],
  outfile: path.join(pkgRoot, 'dist/browser/page.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  jsx: 'automatic',
  legalComments: 'none',
  logLevel: 'silent',
});

fs.mkdirSync(path.join(pkgRoot, 'dist/browser'), { recursive: true });
fs.copyFileSync(path.join(pkgRoot, 'assets/logo.png'), path.join(pkgRoot, 'dist/browser/logo.png'));
