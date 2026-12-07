/**
 * The kit version is the changesets fixed group. @kassis/addon-sdk carries it.
 * Template dependencies use KIT_VERSION_TOKEN until init or the release pin fills it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { checkoutRoot, moduleDir } from './kitPaths.mjs';

export const KIT_VERSION_TOKEN = '__KIT_VERSION__';

/**
 * @param {string} manifestPath
 * @returns {string}
 */
export function readPackageVersion(manifestPath) {
  const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!parsed || typeof parsed.version !== 'string' || parsed.version.length === 0) {
    throw new Error(`No version in ${manifestPath}`);
  }
  return parsed.version;
}

const VERSION_PACKAGE_NAMES = new Set(['@kassis/addon-cli', '@kassis/addon-sdk']);

/**
 * Packed CLI: the bundle lives in lib/, so walk up to the package that owns it.
 * @param {string} metaUrl
 * @returns {string}
 */
function bundledPackageVersion(metaUrl) {
  let dir = moduleDir(metaUrl);
  for (let depth = 0; depth < 8; depth += 1) {
    const manifestPath = path.join(dir, 'package.json');
    if (fs.existsSync(manifestPath)) {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (parsed && VERSION_PACKAGE_NAMES.has(parsed.name)) return readPackageVersion(manifestPath);
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('Kit version not found beside the CLI.');
}

/**
 * Fixed-group version. A checkout reads @kassis/addon-sdk. A packed CLI reads its own package.
 * @param {string} [metaUrl]
 * @returns {string}
 */
export function kitGroupVersion(metaUrl = import.meta.url) {
  const root = checkoutRoot(metaUrl);
  if (root) return readPackageVersion(path.join(root, 'packages', 'addon-sdk', 'package.json'));
  return bundledPackageVersion(metaUrl);
}

/**
 * A caret range on a prerelease also matches the later stable release.
 * `^0.2.0-next-<sha>` installs `0.2.0` when that release exists, so a next
 * snapshot is pinned exactly.
 * @param {string} version
 * @returns {boolean}
 */
export function isPrereleaseVersion(version) {
  return version.includes('-');
}

/**
 * @param {string} [version]
 * @returns {string}
 */
export function kitDependencyRange(version = kitGroupVersion()) {
  if (isPrereleaseVersion(version)) return version;
  return `^${version}`;
}

/**
 * Replace __KIT_VERSION__ on every @kassis dependency that is not a file: spec.
 * @param {string} packageJsonText
 * @param {string} [version]
 * @returns {string}
 */
export function pinKitDependencies(packageJsonText, version = kitGroupVersion()) {
  const parsed = JSON.parse(packageJsonText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('package.json is not an object');
  }
  const range = kitDependencyRange(version);
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    const block = parsed[field];
    if (!block || typeof block !== 'object' || Array.isArray(block)) continue;
    for (const name of Object.keys(block)) {
      if (!name.startsWith('@kassis/')) continue;
      const current = block[name];
      if (typeof current !== 'string' || current.startsWith('file:')) continue;
      if (isPrereleaseVersion(version)) {
        block[name] = version;
        continue;
      }
      block[name] = current.includes(KIT_VERSION_TOKEN)
        ? current.split(KIT_VERSION_TOKEN).join(version)
        : range;
    }
  }
  return `${JSON.stringify(parsed, null, 2)}\n`;
}
