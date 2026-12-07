/**
 * publint and are-the-types-wrong for every package in the changesets fixed group.
 * The release workflow runs this before it packs. A local dry run runs it too.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kitFixedGroup, resolveKitPackages } from './adkKitReleaseLib.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * @param {string} script
 * @param {string[]} args
 * @param {string} cwd
 */
function run(script, args, cwd) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8',
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${path.basename(script)} failed in ${cwd} (${result.status ?? 'signal'})`);
  }
}

/**
 * publint packs with npm scripts ignored, so prepack output has to be on disk.
 * @param {{ dir: string, name: string }} pkg
 * @returns {boolean} true when this call created packages/.../lib
 */
function materializePackLayout(pkg) {
  const script = path.join(pkg.dir, 'prepack.mjs');
  if (!fs.existsSync(script)) return false;
  const lib = path.join(pkg.dir, 'lib');
  const hadLib = fs.existsSync(lib);
  process.stdout.write(`pack layout ${pkg.name}\n`);
  run(script, [], pkg.dir);
  return !hadLib;
}

/** @param {{ dir: string }} pkg @param {boolean} created */
function removePackLayout(pkg, created) {
  if (!created) return;
  fs.rmSync(path.join(pkg.dir, 'lib'), { recursive: true, force: true });
}

/** @param {string} [root] */
export function checkPublishPacks(root = repoRoot) {
  const config = JSON.parse(fs.readFileSync(path.join(root, '.changeset/config.json'), 'utf8'));
  const packages = resolveKitPackages(root, kitFixedGroup(config));
  const publint = path.join(root, 'node_modules/publint/src/cli.js');
  const attw = path.join(root, 'node_modules/@arethetypeswrong/cli/dist/index.js');
  for (const pkg of packages) {
    const created = materializePackLayout(pkg);
    try {
      process.stdout.write(`publint ${pkg.name}\n`);
      run(publint, ['run', '--pack', 'npm', '--level', 'warning'], pkg.dir);
      process.stdout.write(`attw ${pkg.name}\n`);
      // The kit packages are ESM-only. The esm-only profile still fails real type-resolution problems.
      // A raw verification key is an export, not a typed entry.
      const exclude =
        pkg.name === '@kassis/addon-api' ? ['--exclude-entrypoints', './keys/addon_verification_public.key'] : [];
      run(attw, ['--pack', '.', '--format', 'ascii', '--profile', 'esm-only', ...exclude], pkg.dir);
    } finally {
      removePackLayout(pkg, created);
    }
  }
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  try {
    checkPublishPacks();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'publish pack check failed';
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }
}
