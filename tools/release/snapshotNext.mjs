/**
 * Point the changesets fixed group at a next-channel version. Does not commit
 * and does not publish. The release workflow publishes that version with --tag=next.
 *
 *   node tools/release/snapshotNext.mjs [--dry-run] [--sha=<hex>]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kitFixedGroup, resolveKitPackages } from './adkKitReleaseLib.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];

/**
 * @param {string} version
 * @param {string} sha
 * @returns {string}
 */
export function snapshotVersion(version, sha) {
  const base = version.split('-')[0] ?? '';
  if (!/^\d+\.\d+\.\d+$/.test(base)) throw new Error(`bad version: ${version}`);
  if (!/^[0-9a-f]{7,40}$/.test(sha)) throw new Error(`bad commit sha: ${sha}`);
  const next = `${base}-next-${sha.slice(0, 12)}`;
  if (!next.includes('-next-')) throw new Error(`refusing snapshot ${next}`);
  return next;
}

/** @param {string} root @returns {string} */
export function commitSha(root) {
  const fromArg = process.argv.find((arg) => arg.startsWith('--sha='));
  const requested = fromArg ? fromArg.slice('--sha='.length) : process.env.GITHUB_SHA;
  if (requested && /^[0-9a-f]{7,40}$/.test(requested)) return requested;
  const result = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' });
  if (result.error) throw result.error;
  const sha = (result.stdout ?? '').trim();
  if (result.status !== 0 || !/^[0-9a-f]{7,40}$/.test(sha)) {
    throw new Error('could not read the commit sha for the next snapshot');
  }
  return sha;
}

/**
 * @param {string} root
 * @param {string} sha
 * @param {boolean} write
 * @returns {Map<string, string>}
 */
export function applySnapshot(root, sha, write) {
  const config = JSON.parse(fs.readFileSync(path.join(root, '.changeset/config.json'), 'utf8'));
  const packages = resolveKitPackages(root, kitFixedGroup(config));
  /** @type {Map<string, string>} */
  const versions = new Map(packages.map((pkg) => [pkg.name, snapshotVersion(pkg.version, sha)]));
  for (const pkg of packages) {
    const manifestPath = path.join(pkg.dir, 'package.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.version = versions.get(pkg.name);
    for (const field of DEPENDENCY_FIELDS) {
      const block = manifest[field];
      if (!block || typeof block !== 'object' || Array.isArray(block)) continue;
      for (const name of Object.keys(block)) {
        if (versions.has(name)) block[name] = versions.get(name);
      }
    }
    if (write) fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    process.stdout.write(`${pkg.name}@${manifest.version}\n`);
  }
  return versions;
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  try {
    applySnapshot(repoRoot, commitSha(repoRoot), !process.argv.includes('--dry-run'));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'next snapshot failed';
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }
}
