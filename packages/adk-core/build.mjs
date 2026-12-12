/**
 * Compile the deprecated re-exports and copy profiles into dist.
 * The profiles directory is a symlink to @kassis/addon-api. Copying follows it,
 * so the packed tarball holds the JSON files and does not ship the link.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pkgRoot, '../..');
const tsc = path.join(repoRoot, 'node_modules/typescript/lib/tsc.js');
const dist = path.join(pkgRoot, 'dist');

const compiled = spawnSync(
  process.execPath,
  [tsc, '-p', path.join(pkgRoot, 'tsconfig.json'), '--pretty', 'false'],
  { stdio: 'inherit' }
);
if (compiled.status !== 0) process.exit(compiled.status ?? 1);

const profileDest = path.join(dist, 'profiles');
fs.rmSync(profileDest, { recursive: true, force: true });
// A checkout without symlink support (Windows, core.symlinks=false) has a text file here.
const linked = path.join(pkgRoot, 'profiles');
const profileSource = fs.statSync(linked).isDirectory()
  ? linked
  : path.join(repoRoot, 'packages/addon-api/profiles');
fs.cpSync(profileSource, profileDest, { recursive: true, dereference: true });
fs.mkdirSync(path.join(dist, 'cli'), { recursive: true });
fs.copyFileSync(path.join(pkgRoot, 'src/mandatory-contract.mjs'), path.join(dist, 'mandatory-contract.mjs'));
fs.copyFileSync(path.join(pkgRoot, 'src/cli/kassis-addon.mjs'), path.join(dist, 'cli/kassis-addon.mjs'));
fs.copyFileSync(path.join(pkgRoot, 'src/cli/kassis-adk-mcp.mjs'), path.join(dist, 'cli/kassis-adk-mcp.mjs'));
fs.copyFileSync(
  path.join(pkgRoot, 'src/mandatory-contract.d.mts'),
  path.join(dist, 'mandatory-contract.d.mts')
);
