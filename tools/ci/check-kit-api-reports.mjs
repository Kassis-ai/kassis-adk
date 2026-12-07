/**
 * API Extractor gate. Each kit package commits etc/<name>.api.md.
 * The report must match a fresh extract. A diff from the base branch needs a
 * changeset. A removed or changed signature needs a breaking bump (minor while
 * the package is 0.x) and, on a pull request, the api-review label.
 *
 *   node tools/ci/check-kit-api-reports.mjs
 *   node tools/ci/check-kit-api-reports.mjs --write
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bumpsFromChangesetText, mergeBumps, reviewReportChange } from './apiReportDiff.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const extractor = path.join(repoRoot, 'node_modules/@microsoft/api-extractor/bin/api-extractor');
const write = process.argv.includes('--write');

/**
 * @returns {{ name: string, dir: string, config: string, version: string }[]}
 */
function packages() {
  const root = path.join(repoRoot, 'packages');
  /** @type {{ name: string, dir: string, config: string, version: string }[]} */
  const found = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(root, entry.name);
    const config = path.join(dir, 'api-extractor.json');
    const manifestPath = path.join(dir, 'package.json');
    if (!fs.existsSync(config) || !fs.existsSync(manifestPath)) continue;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (typeof manifest.name !== 'string') continue;
    found.push({
      name: manifest.name,
      dir,
      config,
      version: typeof manifest.version === 'string' ? manifest.version : '0.0.0',
    });
  }
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * @param {string} config
 */
function runExtractor(config) {
  const args = [extractor, 'run', '--config', config];
  if (write) args.push('--local');
  const result = spawnSync(process.execPath, args, { cwd: repoRoot, stdio: 'inherit' });
  return result.status === 0;
}

/**
 * @returns {string | null}
 */
function baseRef() {
  if (process.env.GITHUB_EVENT_NAME === 'push' && process.env.GITHUB_REF === 'refs/heads/main') {
    return null;
  }
  const name = process.env.GITHUB_BASE_REF || 'main';
  for (const ref of [`origin/${name}`, name]) {
    const result = spawnSync('git', ['rev-parse', '--verify', '--quiet', ref], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    if (result.status === 0) return ref;
  }
  return null;
}

/**
 * @param {string} ref
 * @param {string} relative
 */
function fileAtRef(ref, relative) {
  const result = spawnSync('git', ['show', `${ref}:${relative}`], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  return result.status === 0 ? result.stdout : '';
}

/**
 * @returns {Map<string, number>}
 */
function changesetBumps() {
  const dir = path.join(repoRoot, '.changeset');
  /** @type {Map<string, number>[]} */
  const maps = [];
  if (!fs.existsSync(dir)) return new Map();
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.md') || name.toLowerCase() === 'readme.md') continue;
    maps.push(bumpsFromChangesetText(fs.readFileSync(path.join(dir, name), 'utf8')));
  }
  return mergeBumps(maps);
}

function hasApiReviewLabel() {
  if (process.env.API_REVIEW_LABEL === '1') return true;
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath || !fs.existsSync(eventPath)) return false;
  const event = JSON.parse(fs.readFileSync(eventPath, 'utf8'));
  const labels = event.pull_request?.labels;
  if (!Array.isArray(labels)) return false;
  return labels.some((label) => label && label.name === 'api-review');
}

function main() {
  if (!fs.existsSync(extractor)) {
    process.stderr.write('Install @microsoft/api-extractor (npm install).\n');
    process.exit(1);
  }
  const list = packages();
  let failed = false;
  for (const pkg of list) {
    if (!runExtractor(pkg.config)) {
      process.stderr.write(`API report drift: ${pkg.name}\n`);
      failed = true;
    }
  }
  if (failed) process.exit(1);

  const base = baseRef();
  if (!base) {
    process.stdout.write('API reports match. Changeset check skipped (no base branch).\n');
    return;
  }
  const bumps = changesetBumps();
  const pullRequest = process.env.GITHUB_EVENT_NAME === 'pull_request';
  const labeled = hasApiReviewLabel();
  /** @type {string[]} */
  const problems = [];
  for (const pkg of list) {
    const reports = fs.readdirSync(path.join(pkg.dir, 'etc')).filter((name) => name.endsWith('.api.md'));
    for (const reportName of reports) {
      const relative = path.posix.join('packages', path.basename(pkg.dir), 'etc', reportName);
      const after = fs.readFileSync(path.join(repoRoot, relative), 'utf8');
      const before = fileAtRef(base, relative);
      const reasons = reviewReportChange({
        before,
        after,
        version: pkg.version,
        bump: bumps.get(pkg.name) ?? 0,
        pullRequest,
        hasLabel: labeled,
      });
      if (reasons.includes('changeset')) {
        problems.push(`${relative} changed and no changeset names ${pkg.name}`);
      }
      if (reasons.includes('bump')) {
        problems.push(
          `${relative} changes a signature. ${pkg.name}@${pkg.version} needs a minor changeset while it is 0.x, or a major changeset from 1.0.0.`
        );
      }
      if (reasons.includes('label')) {
        problems.push(`${relative} changes a signature. The pull request needs the api-review label.`);
      }
    }
  }
  if (problems.length > 0) {
    process.stderr.write(`${problems.join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(`API reports are current against ${base}.\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
