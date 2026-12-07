/**
 * Regenerates committed API Extractor reports and fails when:
 * - the report is stale (api-surface check), or
 * - a report changed in this branch/worktree without a .changeset/*.md file in the same change set, or
 * - a breaking API change lacks a minor/major bump in changesets, or
 * - a pull request with a breaking change lacks the api-review label.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const apiSurfaceScript = path.join(repoRoot, 'tools/adk/api-surface.mjs');
const REPORT_RE = /^packages\/[^/]+\/etc\/[^/]+\.api\.md$/;
const CHANGESET_RE = /^\.changeset\/[^/]+\.md$/;

/** @param {string} p */
function normalizeGitPath(p) {
  return p.replace(/\\/g, '/');
}

/** @param {readonly string[]} args */
function gitLines(...args) {
  const result = spawnSync('git', args, { cwd: repoRoot, encoding: 'utf8' });
  if (result.status !== 0 || !result.stdout) return [];
  return result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** @returns {string | null} */
function resolveDiffBase() {
  const event = process.env.GITHUB_EVENT_NAME;
  const baseRef = process.env.GITHUB_BASE_REF;
  if (event === 'pull_request' && baseRef) {
    const remote = `origin/${baseRef}`;
    const verify = spawnSync('git', ['rev-parse', '--verify', remote], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    if (verify.status === 0) return remote;
  }
  const mergeBase = gitLines('merge-base', 'HEAD', 'main')[0];
  if (mergeBase) return mergeBase;
  return null;
}

/** @param {string | null} base */
function collectChangedPaths(base) {
  /** @type {Set<string>} */
  const paths = new Set();
  if (base) {
    for (const line of gitLines('diff', '--name-only', `${base}...HEAD`)) {
      paths.add(normalizeGitPath(line));
    }
  }
  for (const line of gitLines('diff', '--name-only', 'HEAD')) {
    paths.add(normalizeGitPath(line));
  }
  for (const line of gitLines('diff', '--name-only', '--cached', 'HEAD')) {
    paths.add(normalizeGitPath(line));
  }
  return [...paths];
}

/** @param {string} reportRel */
function readReportAtRef(ref, reportRel) {
  const result = spawnSync('git', ['show', `${ref}:${reportRel}`], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0 || !result.stdout) return null;
  return result.stdout;
}

/** @param {string} text */
function exportHeadings(text) {
  /** @type {Map<string, string>} */
  const headings = new Map();
  let inBlock = false;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '```ts') {
      inBlock = true;
      continue;
    }
    if (trimmed === '```') {
      inBlock = false;
      continue;
    }
    if (!inBlock || !trimmed.startsWith('export ')) continue;
    const head = trimmed.split('{')[0].trim();
    const match = head.match(
      /^export\s+(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(?:async\s+)?(?:type|interface|class|function|const|enum)\s+([A-Za-z0-9_]+)/
    );
    if (match) headings.set(match[1], head);
  }
  return headings;
}

/** @param {Map<string, string>} before @param {Map<string, string>} after */
function detectBreaking(before, after) {
  /** @type {string[]} */
  const reasons = [];
  for (const [name, signature] of before) {
    if (!after.has(name)) {
      reasons.push(`removed export ${name}`);
      continue;
    }
    if (after.get(name) !== signature) {
      reasons.push(`changed export ${name}`);
    }
  }
  return reasons;
}

/** @param {readonly string[]} changedPaths @param {string | null} base */
function breakingApiChanges(changedPaths, base) {
  /** @type {string[]} */
  const reasons = [];
  const reportPaths = changedPaths.filter((p) => REPORT_RE.test(p));
  for (const reportRel of reportPaths) {
    const abs = path.join(repoRoot, reportRel);
    const afterText = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
    const after = exportHeadings(afterText);
    const beforeText =
      base === null ? null : readReportAtRef(base, reportRel) ?? readReportAtRef('HEAD', reportRel);
    const before = beforeText ? exportHeadings(beforeText) : new Map();
    reasons.push(...detectBreaking(before, after));
  }
  return reasons;
}

/** @param {readonly string[]} changedPaths */
function changesetFilesInChangeSet(changedPaths) {
  return changedPaths.filter(
    (p) => CHANGESET_RE.test(p) && !p.endsWith('/README.md') && !p.endsWith('README.md')
  );
}

/**
 * @param {readonly string[]} changedPaths
 * @returns {boolean}
 */
function changesetBumpAllowsBreaking(changedPaths) {
  const inDiff = changesetFilesInChangeSet(changedPaths);
  for (const rel of inDiff) {
    const body = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    if (/:\s*(minor|major)\b/m.test(body)) return true;
  }
  return false;
}

/** @returns {boolean} */
function pullRequestHasApiReviewLabel() {
  const prNumber = process.env.GITHUB_PR_NUMBER;
  const repository = process.env.GITHUB_REPOSITORY;
  if (!prNumber || !repository || process.env.GITHUB_EVENT_NAME !== 'pull_request') {
    return true;
  }
  const gh = spawnSync(
    'gh',
    ['api', `repos/${repository}/pulls/${prNumber}`, '--jq', '.labels[].name'],
    { cwd: repoRoot, encoding: 'utf8', shell: process.platform === 'win32' }
  );
  if (gh.status !== 0) {
    process.stderr.write(
      'Could not read pull request labels (install gh and ensure GITHUB_TOKEN is set).\n'
    );
    return false;
  }
  return gh.stdout
    .split('\n')
    .map((line) => line.trim())
    .includes('api-review');
}

function runApiExtractor() {
  const result = spawnSync(process.execPath, [apiSurfaceScript], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function main() {
  if (!fs.existsSync(apiSurfaceScript)) {
    process.stderr.write(`Missing ${apiSurfaceScript}\n`);
    process.exit(1);
  }
  runApiExtractor();

  const base = resolveDiffBase();
  const changedPaths = collectChangedPaths(base);
  const reportChanges = changedPaths.filter((p) => REPORT_RE.test(p));
  const changesetInDiff = changesetFilesInChangeSet(changedPaths);

  if (reportChanges.length > 0 && changesetInDiff.length === 0) {
    process.stderr.write(
      'API Extractor report changed without a changeset.\n' +
        `Reports: ${reportChanges.join(', ')}\n` +
        'Add a markdown file under .changeset/ (not README.md) describing the bump.\n'
    );
    process.exit(1);
  }

  const breaking = breakingApiChanges(changedPaths, base);
  if (breaking.length > 0) {
    if (!changesetBumpAllowsBreaking(changedPaths)) {
      process.stderr.write(
        'Breaking public API change requires a minor (or major) changeset while packages are 0.x.\n' +
          `${breaking.join('\n')}\n`
      );
      process.exit(1);
    }
    if (!pullRequestHasApiReviewLabel()) {
      process.stderr.write(
        'Breaking public API change requires the api-review label on this pull request.\n' +
          `${breaking.join('\n')}\n`
      );
      process.exit(1);
    }
  }

  process.stdout.write(
    `kit API reports OK (${reportChanges.length ? `${reportChanges.length} report(s) in diff` : 'no report diff'})\n`
  );
}

main();