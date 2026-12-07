/**
 * Pack fixed-group packages the public kit tarballs depend on, and install
 * those tarballs without asking the registry for the current version.
 */
import fs from 'node:fs';
import path from 'node:path';
import { kitFixedGroup, resolveKitPackages } from '../release/adkKitReleaseLib.mjs';
import { runNpm } from './run-npm.mjs';

/**
 * @param {string} stdout
 * @returns {string}
 */
export function packFilename(stdout) {
  let end = stdout.lastIndexOf(']');
  let parsed = null;
  while (end >= 0 && parsed === null) {
    let start = stdout.lastIndexOf('[', end);
    while (start >= 0) {
      try {
        const candidate = JSON.parse(stdout.slice(start, end + 1));
        if (Array.isArray(candidate) && candidate.length > 0) {
          parsed = candidate;
          break;
        }
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
      start = stdout.lastIndexOf('[', start - 1);
    }
    end = stdout.lastIndexOf(']', end - 1);
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error(`npm pack did not return JSON\n${stdout}`);
  }
  const first = parsed[0];
  if (
    first === null ||
    typeof first !== 'object' ||
    !('filename' in first) ||
    typeof first.filename !== 'string'
  ) {
    throw new Error('npm pack JSON has no filename');
  }
  return first.filename;
}

/**
 * @param {string} destination
 * @param {string} filename
 * @returns {string}
 */
export function packedFile(destination, filename) {
  const base = path.basename(filename);
  const inDest = path.join(destination, base);
  if (fs.existsSync(inDest)) return inDest;
  if (fs.existsSync(filename)) return filename;
  throw new Error(`npm pack did not write ${base}`);
}

/**
 * Fixed-group packages required to install `seeds`, dependencies first.
 * A package the seeds do not depend on (directly or through the group) is omitted.
 * @param {string} root
 * @param {readonly string[]} seeds
 */
export function installClosure(root, seeds) {
  const config = JSON.parse(fs.readFileSync(path.join(root, '.changeset/config.json'), 'utf8'));
  const ordered = resolveKitPackages(root, kitFixedGroup(config));
  const inGroup = new Set(ordered.map((pkg) => pkg.name));
  /** @type {Set<string>} */
  const needed = new Set(seeds.filter((name) => inGroup.has(name)));
  const byName = new Map(ordered.map((pkg) => [pkg.name, pkg]));
  const queue = [...needed];
  while (queue.length > 0) {
    const name = queue.pop();
    const pkg = byName.get(name);
    if (!pkg) continue;
    for (const dep of pkg.dependencies) {
      if (!inGroup.has(dep) || needed.has(dep)) continue;
      needed.add(dep);
      queue.push(dep);
    }
  }
  return ordered.filter((pkg) => needed.has(pkg.name));
}

/**
 * @param {string} root
 * @param {string} destination
 * @param {readonly { name: string, file: string }[]} packed
 */
export function appendWorkspaceTarballs(root, destination, packed) {
  const have = new Set(packed.map((item) => item.name));
  const missing = installClosure(root, [...have]).filter((pkg) => !have.has(pkg.name));
  /** @type {{ name: string, file: string }[]} */
  const added = [];
  for (const pkg of missing) {
    process.stdout.write(`build ${pkg.name}\n`);
    runNpm(['run', 'build'], pkg.dir, 'inherit');
    process.stdout.write(`pack ${pkg.name}\n`);
    const stdout = runNpm(['pack', '--json', '--pack-destination', destination], pkg.dir, 'pipe');
    added.push({ name: pkg.name, file: packedFile(destination, packFilename(stdout)) });
  }
  return [...packed, ...added];
}

/** @param {string} file */
export function fileSpec(file) {
  return `file:${path.resolve(file).split(path.sep).join('/')}`;
}

/**
 * @param {readonly { name: string, file: string }[]} tarballs
 * @param {Record<string, string>} [extraDependencies]
 */
export function localInstallManifest(tarballs, extraDependencies = {}) {
  /** @type {Record<string, string>} */
  const dependencies = { ...extraDependencies };
  /** @type {Record<string, string>} */
  const overrides = {};
  for (const item of tarballs) {
    const spec = fileSpec(item.file);
    dependencies[item.name] = spec;
    if (item.name.startsWith('@kassis/')) overrides[item.name] = spec;
  }
  return { private: true, dependencies, overrides };
}

/**
 * @param {Record<string, unknown>} manifest
 * @param {Record<string, string>} specs
 */
export function pinFileSpecs(manifest, specs) {
  /** @type {Record<string, string>} */
  const overrides = isRecord(manifest.overrides) ? { ...manifest.overrides } : {};
  for (const [name, spec] of Object.entries(specs)) {
    if (!spec.startsWith('file:')) continue;
    let placed = false;
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
      const block = manifest[field];
      if (isRecord(block) && typeof block[name] === 'string') {
        block[name] = spec;
        placed = true;
      }
    }
    if (!placed && name.startsWith('@kassis/')) {
      if (!isRecord(manifest.dependencies)) manifest.dependencies = {};
      manifest.dependencies[name] = spec;
    }
    if (name.startsWith('@kassis/')) overrides[name] = spec;
  }
  if (Object.keys(overrides).length > 0) manifest.overrides = overrides;
  return manifest;
}

/**
 * @param {string} dir
 * @param {readonly { name: string, file: string }[]} tarballs
 * @param {{ extraDependencies?: Record<string, string>, npmrc?: string, offline?: boolean, cacheDir?: string, stdio?: 'pipe' | 'inherit' }} [options]
 */
export function installLocalTarballs(dir, tarballs, options = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const manifest = localInstallManifest(tarballs, options.extraDependencies ?? {});
  fs.writeFileSync(path.join(dir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  if (typeof options.npmrc === 'string') {
    const text = options.npmrc.endsWith('\n') ? options.npmrc : `${options.npmrc}\n`;
    fs.writeFileSync(path.join(dir, '.npmrc'), text);
  }
  /** @type {string[]} */
  const args = ['install', '--no-package-lock', '--no-audit', '--no-fund'];
  /** @type {Record<string, string | undefined>} */
  const env = {};
  if (options.cacheDir) args.push('--cache', options.cacheDir);
  if (options.offline) {
    if (!options.cacheDir) throw new Error('offline install needs a cache directory');
    args.push('--offline');
    env.npm_config_offline = 'true';
    env.npm_config_audit = 'false';
    env.npm_config_fund = 'false';
  }
  runNpm(args, dir, options.stdio ?? 'pipe', env);
}

/** @param {unknown} value @returns {value is Record<string, string>} */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
