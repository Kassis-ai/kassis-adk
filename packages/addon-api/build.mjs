// Protocol sources are .mjs; MCP is TypeScript. Published entries use dist JavaScript.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pkgRoot, '../..');
const tsc = path.join(repoRoot, 'node_modules/typescript/lib/tsc.js');
const dist = path.join(pkgRoot, 'dist');
const protocolDist = path.join(dist, 'protocol');

const compiled = spawnSync(
  process.execPath,
  [tsc, '-p', path.join(pkgRoot, 'tsconfig.json'), '--pretty', 'false'],
  { stdio: 'inherit' }
);
if (compiled.status !== 0) process.exit(compiled.status ?? 1);

function publishMjsModule(dir) {
  const emitted = path.join(dir, 'index.mjs');
  const published = path.join(dir, 'index.js');
  if (!fs.existsSync(emitted)) return;
  fs.rmSync(published, { force: true });
  fs.renameSync(emitted, published);
  fs.copyFileSync(path.join(pkgRoot, 'src/protocol/index.d.ts'), path.join(dir, 'index.d.ts'));
  fs.rmSync(path.join(dir, 'index.d.mts'), { force: true });
}

publishMjsModule(protocolDist);

fs.copyFileSync(
  path.join(pkgRoot, 'src/protocol/addonContentHash.config.json'),
  path.join(protocolDist, 'addonContentHash.config.json')
);

const rootPublished = path.join(dist, 'index.js');
fs.writeFileSync(
  rootPublished,
  "export * from './protocol/index.js';\nexport * from './mcp/index.js';\nexport * from './host/index.js';\n",
  'utf8'
);
fs.writeFileSync(
  path.join(dist, 'index.d.ts'),
  "export * from './protocol/index.js';\nexport * from './mcp/index.js';\nexport * from './host/index.js';\n",
  'utf8'
);