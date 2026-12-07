/**
 * Compile the command library and copy the engine plus the data files it reads by path.
 * Committed package.json keeps src entries. prepack points the tarball at dist.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pkgRoot, '../..');
const tsc = path.join(repoRoot, 'node_modules/typescript/lib/tsc.js');
const dist = path.join(pkgRoot, 'dist');
const kit = path.join(pkgRoot, 'src/kit');

const compiled = spawnSync(
  process.execPath,
  [tsc, '-p', path.join(pkgRoot, 'tsconfig.json'), '--pretty', 'false'],
  { stdio: 'inherit' }
);
if (compiled.status !== 0) process.exit(compiled.status ?? 1);

const engineDist = path.join(dist, 'kit/engine');
fs.mkdirSync(engineDist, { recursive: true });
for (const name of fs.readdirSync(path.join(kit, 'engine'))) {
  if (name.endsWith('.mjs') || name.endsWith('.d.mts')) {
    fs.copyFileSync(path.join(kit, 'engine', name), path.join(engineDist, name));
  }
}
fs.cpSync(path.join(kit, 'discovery'), path.join(dist, 'kit/discovery'), { recursive: true });
fs.cpSync(path.join(kit, 'client-docs'), path.join(dist, 'kit/client-docs'), { recursive: true });
fs.cpSync(path.join(repoRoot, 'packages/addon-api/profiles'), path.join(dist, 'kit/engine/profiles'), {
  recursive: true,
});
fs.copyFileSync(
  path.join(repoRoot, 'packages/addon-api/keys/addon_verification_public.key'),
  path.join(dist, 'kit/engine/addon_verification_public.key')
);

function rewriteDeclarationExtensions(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteDeclarationExtensions(full);
      continue;
    }
    if (!entry.name.endsWith('.d.ts')) continue;
    const text = fs.readFileSync(full, 'utf8');
    const next = text.replaceAll(/from (['"])(\.[^'"]+)\.ts\1/g, 'from $1$2.js$1');
    if (next !== text) fs.writeFileSync(full, next);
  }
}

rewriteDeclarationExtensions(dist);
fs.writeFileSync(
  path.join(dist, 'api-surface.d.ts'),
  "export * from './index.js';\nexport * from './kit/testing.js';\n"
);
