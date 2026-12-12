/**
 * Compare API Extractor reports and the changesets that must accompany a change.
 * A removed or rewritten export is breaking. On 0.x that needs a minor bump.
 */

export const BUMP_RANK = { patch: 1, minor: 2, major: 3 };

/**
 * @param {string} report
 * @returns {Map<string, string>}
 */
export function signatureMap(report) {
  const fence = report.split('```ts')[1]?.split('```')[0] ?? '';
  /** @type {Map<string, string>} */
  const signatures = new Map();
  const lines = fence.split('\n');
  /** @type {string[]} */
  let block = [];
  let depth = 0;
  const flush = () => {
    if (block.length === 0) return;
    const text = block.join('\n').trim();
    const name = exportName(text);
    if (name) signatures.set(name, text);
    block = [];
    depth = 0;
  };
  for (const line of lines) {
    if (block.length === 0) {
      if (!line.startsWith('export ')) continue;
      block = [line];
      depth = braceDelta(line);
      if (depth <= 0) flush();
      continue;
    }
    block.push(line);
    depth += braceDelta(line);
    if (depth <= 0) flush();
  }
  flush();
  return signatures;
}

/**
 * @param {string} rawBefore
 * @param {string} rawAfter
 * @returns {{ changed: boolean, breaking: boolean, breakingNames: string[] }}
 */
export function classifyApiDiff(rawBefore, rawAfter) {
  // A Windows checkout with core.autocrlf has CRLF; the base branch stores LF.
  const before = rawBefore.replace(/\r\n/g, '\n');
  const after = rawAfter.replace(/\r\n/g, '\n');
  if (before === after) return { changed: false, breaking: false, breakingNames: [] };
  const previous = signatureMap(before);
  const next = signatureMap(after);
  /** @type {string[]} */
  const breakingNames = [];
  for (const [name, text] of previous) {
    if (next.get(name) !== text) breakingNames.push(name);
  }
  const changed = before !== after;
  return { changed, breaking: breakingNames.length > 0, breakingNames };
}

/**
 * @param {string} version
 * @returns {number}
 */
export function breakingRank(version) {
  const major = Number(String(version).split('.')[0]);
  return Number.isFinite(major) && major >= 1 ? BUMP_RANK.major : BUMP_RANK.minor;
}

/**
 * @param {string} text
 * @returns {Map<string, number>}
 */
export function bumpsFromChangesetText(text) {
  /** @type {Map<string, number>} */
  const bumps = new Map();
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!front) return bumps;
  for (const line of front[1].split(/\r?\n/)) {
    const match = line.match(/^["']?(@[^"':]+)["']?\s*:\s*(major|minor|patch)\s*$/);
    if (!match) continue;
    const rank = BUMP_RANK[match[2]] ?? 0;
    bumps.set(match[1], Math.max(bumps.get(match[1]) ?? 0, rank));
  }
  return bumps;
}

/**
 * @param {readonly Map<string, number>[]} maps
 * @returns {Map<string, number>}
 */
export function mergeBumps(maps) {
  /** @type {Map<string, number>} */
  const merged = new Map();
  for (const map of maps) {
    for (const [name, rank] of map) merged.set(name, Math.max(merged.get(name) ?? 0, rank));
  }
  return merged;
}

/**
 * @param {{ before: string, after: string, version: string, bump: number, pullRequest: boolean, hasLabel: boolean }} input
 * @returns {string[]}
 */
export function reviewReportChange(input) {
  const diff = classifyApiDiff(input.before, input.after);
  if (!diff.changed) return [];
  /** @type {string[]} */
  const failures = [];
  if (input.bump < BUMP_RANK.patch) failures.push('changeset');
  if (diff.breaking && input.bump < breakingRank(input.version)) failures.push('bump');
  if (diff.breaking && input.pullRequest && !input.hasLabel) failures.push('label');
  return failures;
}

/**
 * @param {string} line
 */
function braceDelta(line) {
  return count(line, '{') - count(line, '}');
}

/**
 * @param {string} line
 * @param {string} token
 */
function count(line, token) {
  return line.split(token).length - 1;
}

/**
 * @param {string} block
 */
function exportName(block) {
  const first = block.split('\n')[0];
  const declared = first.match(
    /^export (?:declare )?(?:default )?(?:abstract )?(?:class|interface|type|function|const|enum) (\w+)/
  );
  if (declared) return declared[1];
  const named = first.match(/^export \{ ([^}]+) \}/);
  if (!named) return '';
  const piece = named[1].split(',')[0].trim();
  const alias = piece.split(/\s+as\s+/);
  return (alias[1] ?? alias[0]).trim();
}
