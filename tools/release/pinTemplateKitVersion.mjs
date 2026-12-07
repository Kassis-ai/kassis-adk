/**
 * Write the fixed-group version into templates/kassis-addon/package.json.
 * The template source keeps __KIT_VERSION__. This runs in the release workspace
 * before the CLI is packed, so the published template matches the version being published.
 *
 *   node tools/release/pinTemplateKitVersion.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinKitDependencies } from '../../packages/addon-cli/src/kit/engine/kitVersion.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const templatePackage = path.join(repoRoot, 'templates', 'kassis-addon', 'package.json');

export function pinTemplateFile(file = templatePackage) {
  const next = pinKitDependencies(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, next);
  return file;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write(`${pinTemplateFile()}\n`);
}
