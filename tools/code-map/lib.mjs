/**
 * Shared helpers for the code map (.agents/code-map): git file list, glob
 * matching, frontmatter parsing and card loading. No dependencies.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');
export const MAP_DIR = path.join(REPO, '.agents', 'code-map');
export const CARDS_DIR = path.join(MAP_DIR, 'features');
export const LAYERS_DIR = path.join(MAP_DIR, 'layers');
export const LAYERS_CONFIG = path.join(MAP_DIR, 'layers.json');
export const BASELINE_PATH = path.join(MAP_DIR, 'coverage-baseline.json');
export const INDEX_PATH = path.join(MAP_DIR, 'INDEX.md');

/** Tracked plus untracked-but-not-ignored files, so the check works before a commit. */
export function listRepoFiles() {
  const out = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    {
      cwd: REPO,
      maxBuffer: 256 * 1024 * 1024,
    }
  ).toString('utf8');
  return [...new Set(out.split('\0').filter(Boolean))].filter((f) =>
    fs.existsSync(path.join(REPO, f))
  );
}

/** A pattern also matches everything below it, so `src/features/flags` covers the folder. */
export function compile(pattern) {
  let p = pattern.replace(/\\/g, '/');
  if (p.endsWith('/')) p = p.slice(0, -1);
  let re = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '*') {
      if (p[i + 1] === '*') {
        i++;
        if (p[i + 1] === '/') {
          i++;
          re += '(?:.*/)?';
        } else re += '.*';
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}(?:/.*)?$`);
}

const unquote = (s) => s.replace(/^(['"])(.*)\1$/, '$2');

function splitInline(v) {
  return v
    .replace(/^\[/, '')
    .replace(/\]$/, '')
    .split(',')
    .map((s) => unquote(s.trim()))
    .filter(Boolean);
}

/** Small YAML subset: `key: value`, `key: [a, b]`, and `key:` followed by `- item` lines. */
export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return null;
  const data = {};
  let key = null;
  // Prettier wraps long `[a, b]` lists over several lines; join them back first.
  const front = m[1].replace(/\[[^\]]*\]/g, (list) => list.replace(/\s*\r?\n\s*/g, ' '));
  for (const raw of front.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '');
    if (!line.trim()) continue;
    const flow = /^\s+(\[.*\])\s*$/.exec(line);
    if (flow && key) {
      data[key] = splitInline(flow[1]);
      continue;
    }
    const item = /^\s+-\s+(.*)$/.exec(line);
    if (item && key) {
      if (!Array.isArray(data[key])) data[key] = [];
      data[key].push(unquote(item[1].trim()));
      continue;
    }
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) throw new Error(`cannot parse frontmatter line: ${raw}`);
    key = kv[1];
    const v = kv[2].trim();
    if (v === '') data[key] = [];
    else if (v.startsWith('[')) data[key] = splitInline(v);
    else data[key] = unquote(v);
  }
  return { data, body: m[2] };
}

export function loadLayers() {
  return JSON.parse(fs.readFileSync(LAYERS_CONFIG, 'utf8'));
}

/** Cards are the .md files in features/ whose name does not start with `_`. */
export function loadCards() {
  if (!fs.existsSync(CARDS_DIR)) return [];
  return fs
    .readdirSync(CARDS_DIR)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .sort()
    .map((file) => {
      const rel = `.agents/code-map/features/${file}`;
      const text = fs.readFileSync(path.join(CARDS_DIR, file), 'utf8');
      try {
        const parsed = parseFrontmatter(text);
        if (!parsed) return { file, rel, text, error: 'missing frontmatter block' };
        return { file, rel, text, ...parsed };
      } catch (e) {
        return { file, rel, text, error: e.message };
      }
    });
}

export const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []);

/** Repo paths written in backticks in a card body. Skips placeholders such as `<name>`. */
const ROOT_RE =
  /^(packages|tools|scripts|templates|docs|__tests__|kassis-skills|\.github|\.cursor|\.agents|\.githooks|\.changeset)\//;

export function extractPaths(body) {
  const found = [];
  for (const m of body.matchAll(/`([^`\s]+)`/g)) {
    const t = m[1];
    if (ROOT_RE.test(t) && !t.includes('<')) found.push(t);
  }
  return found;
}

/** Bare file names in backticks (`registry.ts`, `*Types.ts`), checked by basename. */
const NAME_RE = /^[\w.*-]+\.(ts|tsx|js|jsx|mjs|cjs|json|md|mdc|sql|prisma|css)$/;

export function extractNames(body) {
  const found = [];
  for (const m of body.matchAll(/`([^`\s]+)`/g)) if (NAME_RE.test(m[1])) found.push(m[1]);
  return found;
}

/** Text of one `## Heading` section, up to the next `## ` heading. */
export function section(body, heading) {
  const re = new RegExp(`^## ${heading}[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm');
  const m = re.exec(body);
  return m ? m[1] : null;
}
