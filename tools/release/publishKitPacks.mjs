/**
 * Publish packed kit tarballs. Versions already on npm are skipped, so a
 * missed package such as @kassis/mcp-contract@0.2.0 is published on the next
 * real run and the others are left alone.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { runNpm } from '../adk/airgap-bundle.mjs';
import { INDEX_FILE, assertPublishAllowed } from './adkKitReleaseLib.mjs';

/**
 * @param {string} tarball
 * @param {NodeJS.ProcessEnv} env
 * @returns {string[]}
 */
export function npmPublishArgs(tarball, env) {
  /** @type {string[]} */
  const args = ['publish', tarball, '--access', 'public'];
  if (env.ADK_KIT_PROVENANCE === '1') args.push('--provenance');
  if (env.ADK_KIT_DRY_RUN === '1') args.push('--dry-run');
  return args;
}

/**
 * @param {string} message
 * @returns {boolean}
 */
function registryMiss(message) {
  return message.includes('E404') || message.includes('404 Not Found');
}

/**
 * @param {string} name
 * @param {string} version
 * @param {string} cwd
 * @returns {boolean}
 */
export function versionIsOnNpm(name, version, cwd) {
  try {
    const out = runNpm(['view', `${name}@${version}`, 'version'], cwd, 'pipe');
    return out.trim().length > 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (registryMiss(message)) return false;
    throw error;
  }
}

/**
 * @param {{ name: string, version: string }[]} packs
 * @param {(name: string, version: string) => boolean} isOnNpm
 * @returns {{ name: string, version: string }[]}
 */
export function packsToPublish(packs, isOnNpm) {
  return packs.filter((pack) => !isOnNpm(pack.name, pack.version));
}

/**
 * @param {number} seconds
 */
function pause(seconds) {
  const result = spawnSync(
    process.execPath,
    ['-e', `setTimeout(() => {}, ${seconds * 1000})`],
    { stdio: 'ignore' }
  );
  if (result.status !== 0) throw new Error('Could not wait for the npm registry');
}

/**
 * @param {string} dir
 * @param {NodeJS.ProcessEnv} env
 * @param {string} repoRoot
 */
export function publishPackedKits(dir, env, repoRoot) {
  assertPublishAllowed(env);
  const indexPath = path.join(dir, INDEX_FILE);
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  if (!index || !Array.isArray(index.packages)) throw new Error('index.json has no packages');
  /** @type {{ name: string, version: string, file: string }[]} */
  const packs = [];
  for (const item of index.packages) {
    if (!item || typeof item.file !== 'string' || typeof item.name !== 'string') {
      throw new Error('index.json entry is not a package');
    }
    if (typeof item.version !== 'string' || item.file.includes('..') || path.isAbsolute(item.file)) {
      throw new Error(`refusing tarball path ${item.file}`);
    }
    const tarball = path.join(dir, item.file);
    if (!fs.existsSync(tarball)) throw new Error(`tarball is missing: ${item.file}`);
    packs.push({ name: item.name, version: item.version, file: tarball });
  }
  const pending = packsToPublish(packs, (name, version) => versionIsOnNpm(name, version, repoRoot));
  for (const pack of packs) {
    if (!pending.includes(pack)) process.stdout.write(`skip ${pack.name}@${pack.version}\n`);
  }
  for (const pack of pending) {
    process.stdout.write(`${env.ADK_KIT_DRY_RUN === '1' ? 'dry-run' : 'publish'} ${pack.name}@${pack.version}\n`);
    runNpm(npmPublishArgs(pack.file, env), repoRoot, 'inherit');
  }
  if (env.ADK_KIT_DRY_RUN === '1') return;
  for (const pack of packs) {
    let seen = false;
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      if (versionIsOnNpm(pack.name, pack.version, repoRoot)) {
        seen = true;
        break;
      }
      if (attempt < 4) pause(5);
    }
    if (!seen) throw new Error(`${pack.name}@${pack.version} is not on npm after publish`);
  }
}
