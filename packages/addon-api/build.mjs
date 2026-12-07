/**
 * Compile the protocol (.mjs) and the MCP contract (.ts).
 * Published entries are dist/protocol/index.js and dist/mcp/index.js.
 * The content-hash scope file is read by path, so the build copies it beside the protocol module.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pkgRoot, '../..');
const tsc = path.join(repoRoot, 'node_modules/typescript/lib/tsc.js');

function compile(tsconfig) {
  const compiled = spawnSync(
    process.execPath,
    [tsc, '-p', path.join(pkgRoot, tsconfig), '--pretty', 'false'],
    { stdio: 'inherit' }
  );
  if (compiled.status !== 0) process.exit(compiled.status ?? 1);
}

compile('tsconfig.protocol.json');
const protocolDist = path.join(pkgRoot, 'dist/protocol');
fs.renameSync(path.join(protocolDist, 'index.mjs'), path.join(protocolDist, 'index.js'));
fs.copyFileSync(path.join(pkgRoot, 'src/protocol/index.d.ts'), path.join(protocolDist, 'index.d.ts'));
fs.rmSync(path.join(protocolDist, 'index.d.mts'), { force: true });
fs.copyFileSync(
  path.join(pkgRoot, 'src/protocol/addonContentHash.config.json'),
  path.join(protocolDist, 'addonContentHash.config.json')
);

compile('tsconfig.mcp.json');
const contractDist = path.join(pkgRoot, 'dist/mandatory-contract');
fs.mkdirSync(contractDist, { recursive: true });
fs.copyFileSync(
  path.join(pkgRoot, 'src/mandatory-contract/mandatoryContract.mjs'),
  path.join(contractDist, 'mandatoryContract.mjs')
);
fs.copyFileSync(
  path.join(pkgRoot, 'src/mandatory-contract/mandatoryContractParse.mjs'),
  path.join(contractDist, 'mandatoryContractParse.mjs')
);
fs.copyFileSync(
  path.join(pkgRoot, 'src/mandatory-contract/mandatoryContract.d.mts'),
  path.join(contractDist, 'mandatoryContract.d.mts')
);
fs.writeFileSync(
  path.join(pkgRoot, 'dist/public-api.d.ts'),
  "export * from './protocol/index.js';\nexport * from './mcp/index.js';\nexport * from './mandatory-contract/mandatoryContract.mjs';\n"
);
