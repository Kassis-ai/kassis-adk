#!/usr/bin/env node
/**
 * Shrink-only file size ratchet for packages/, tools/, scripts/ and templates/.
 *
 * Code Complete and AGENTS.md say a file should stay small enough to read in
 * one go. Files that already exceed the limit stay in the baseline; the gate
 * fails the changes that make things worse:
 *
 *   - a file over LIMIT lines that is not in the baseline (new or grown past it)
 *   - a baselined file that grew
 *   - a baselined file that shrank, was deleted or fell to LIMIT or below and
 *     whose baseline entry is still higher (lower or remove it)
 *
 * Documented KEEP files live in file-size-exemptions.json (not in the baseline).
 *
 * Lines are raw lines (blank lines and comments count), so the number matches
 * `wc -l`. Tests, declaration files, generated and built folders are skipped.
 *
 *   node tools/ci/check-file-size.mjs           # check
 *   node tools/ci/check-file-size.mjs --write   # rewrite the baseline from the tree
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIMIT = 300;
export const ROOTS = ['packages', 'tools', 'scripts', 'templates'];
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const SKIP_DIR = /(^|\/)(node_modules|dist|generated|knowledge-base|__tests__|__mocks__)\//;
const SKIP_FILE = /(\.d\.ts|\.d\.mts|\.test\.[cm]?[jt]sx?|\.spec\.[cm]?[jt]sx?)$/;

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BASELINE_PATH = path.join(HERE, 'file-size-baseline.json');
export const EXEMPTIONS_PATH = path.join(HERE, 'file-size-exemptions.json');

export function isCountedFile(rel) {
  const p = rel.replace(/\\/g, '/');
  return (
    ROOTS.some((r) => p.startsWith(`${r}/`)) &&
    CODE.test(p) &&
    !SKIP_DIR.test(p) &&
    !SKIP_FILE.test(p)
  );
}

export function countLines(text) {
  if (text === '') return 0;
  const n = text.split('\n').length;
  return text.endsWith('\n') ? n - 1 : n;
}

function listFiles(cwd) {
  const out = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', ...ROOTS],
    { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  return out
    .split('\0')
    .filter(Boolean)
    .map((f) => f.replace(/\\/g, '/'));
}

/** Files over LIMIT lines: { path: lines }. */
export function measure(cwd = process.cwd()) {
  const found = {};
  for (const rel of listFiles(cwd)) {
    if (!isCountedFile(rel)) continue;
    const abs = path.join(cwd, rel);
    if (!fs.existsSync(abs)) continue;
    const lines = countLines(fs.readFileSync(abs, 'utf8'));
    if (lines > LIMIT) found[rel] = lines;
  }
  return Object.fromEntries(Object.entries(found).sort(([a], [b]) => a.localeCompare(b)));
}

export function loadExemptions() {
  if (!fs.existsSync(EXEMPTIONS_PATH)) return {};
  return JSON.parse(fs.readFileSync(EXEMPTIONS_PATH, 'utf8'));
}

/** Validate KEEP exemptions and growth caps (exempt files are not baselined). */
export function validateExemptions(found, allowed, exemptions, cwd = process.cwd()) {
  const problems = [];
  for (const [file, meta] of Object.entries(exemptions)) {
    if (!meta || typeof meta !== 'object') {
      problems.push(`${file}: exemption entry must be an object`);
      continue;
    }
    const reason = typeof meta.reason === 'string' ? meta.reason.trim() : '';
    const category = typeof meta.category === 'string' ? meta.category.trim() : '';
    if (!reason) problems.push(`${file}: exemption missing reason`);
    if (!category) problems.push(`${file}: exemption missing category`);
    const maxLines = meta.maxLines;
    if (typeof maxLines !== 'number' || !Number.isFinite(maxLines) || maxLines <= LIMIT) {
      problems.push(`${file}: exemption maxLines must be a number greater than ${LIMIT}`);
    }
    if (allowed[file] != null) {
      problems.push(
        `${file} is exempt but still in the baseline; remove it (npm run ci:size:files:update)`
      );
    }
    const abs = path.join(cwd, file);
    if (!fs.existsSync(abs)) {
      problems.push(`${file}: exempt path does not exist; remove the exemption entry`);
      continue;
    }
    const lines = found[file] ?? 0;
    if (lines === 0) {
      problems.push(
        `${file} is at most ${LIMIT} lines; remove it from file-size-exemptions.json`
      );
      continue;
    }
    if (lines > maxLines) {
      problems.push(
        `${file} grew past exemption cap ${maxLines} -> ${lines} lines; split or raise maxLines with review`
      );
    }
  }
  return problems;
}

/** Problems between what the tree has and what the baseline allows (exempt paths omitted). */
export function compare(found, allowed, exemptions = {}) {
  const problems = [];
  for (const [file, lines] of Object.entries(found)) {
    if (exemptions[file]) continue;
    const cap = allowed[file];
    if (cap == null) {
      problems.push(`${file} has ${lines} lines (limit ${LIMIT}); split it instead of adding it`);
    } else if (lines > cap) {
      problems.push(`${file} grew ${cap} -> ${lines} lines; split it instead of growing it`);
    }
  }
  for (const [file, cap] of Object.entries(allowed)) {
    if (exemptions[file]) continue;
    const lines = found[file] ?? 0;
    if (lines < cap) {
      problems.push(
        lines === 0
          ? `${file} is gone or at most ${LIMIT} lines; remove it from the baseline (npm run ci:size:files:update)`
          : `${file} shrank ${cap} -> ${lines}; lower the baseline (npm run ci:size:files:update)`
      );
    }
  }
  return problems;
}

function baselineForWrite(found, exemptions) {
  const out = {};
  for (const [file, lines] of Object.entries(found)) {
    if (!exemptions[file]) out[file] = lines;
  }
  return out;
}

function main() {
  const cwd = process.cwd();
  const found = measure(cwd);
  const exemptions = loadExemptions();
  if (process.argv.includes('--write')) {
    const baseline = baselineForWrite(found, exemptions);
    fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(
      `wrote ${Object.keys(baseline).length} files over ${LIMIT} lines (${Object.keys(exemptions).length} exempt)`
    );
    return;
  }
  const allowed = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  const problems = [
    ...validateExemptions(found, allowed, exemptions, cwd),
    ...compare(found, allowed, exemptions),
  ];
  if (problems.length > 0) {
    console.error('ci:size:files failed:');
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  const exemptCount = Object.keys(exemptions).length;
  const baselineCount = Object.keys(found).filter((f) => !exemptions[f]).length;
  console.log(
    `ci:size:files OK (${baselineCount} baselined, ${exemptCount} exempt, none grew)`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}