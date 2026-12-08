#!/usr/bin/env node
/**
 * Blocking gate for the agent code map in .agents/code-map.
 *
 * A bad map is worse than no map, so this fails on anything that could send an
 * agent to the wrong place:
 *   - a card with missing fields or sections, too long, or with a table (use lists)
 *   - a path in a card (backticks) or in `owns` that matches no file, a path with
 *     a line number or braces, or a bare file name (`registry.ts`) found nowhere
 *   - a file owned by two cards (the file-to-card lookup must be unambiguous)
 *   - duplicate ids, aliases that collide, unknown `related` / `parent` ids
 *   - INDEX.md or layers/*.md out of date (run `npm run code-map:build`)
 *   - a feature folder with files no card owns (shrink-only baseline, like file size)
 *
 *   node tools/ci/check-code-map.mjs
 */
import fs from 'node:fs';
import {
  asList,
  BASELINE_PATH,
  compile,
  extractNames,
  extractPaths,
  listRepoFiles,
  loadCards,
  loadLayers,
  section,
} from '../code-map/lib.mjs';
import { renderLayers } from '../code-map/render.mjs';
import { findUnmappedUnits, listUnits, ownedBy, unownedFiles } from '../code-map/coverage.mjs';

const MAX_LINES = 150;
const MAX_BYTES = 8000;
const MAX_START_HERE = 8;
const KINDS = ['core', 'addon', 'cross-cutting'];
const FACETS = ['core', 'display', 'analytics', 'api', 'data', 'workers'];
const REQUIRED = ['id', 'title', 'summary', 'kind', 'group', 'touches', 'owns', 'verified'];
const SECTIONS = ['Start here', 'Where it lives', 'Gotchas', 'Tests'];
const errors = [];
const fail = (card, msg) => errors.push(`${card ? card.rel : 'code-map'}: ${msg}`);

const files = listRepoFiles();
const layers = loadLayers();
const cards = loadCards();
const basenames = [...new Set(files.map((f) => f.slice(f.lastIndexOf('/') + 1)))];
const basenameSet = new Set(basenames);
const matches = (pattern) => {
  const re = compile(pattern);
  return files.some((f) => re.test(f));
};
const nameExists = (name) => {
  if (!name.includes('*')) return basenameSet.has(name);
  const re = compile(name);
  return basenames.some((b) => re.test(b));
};

function checkFields(card) {
  const d = card.data;
  for (const k of REQUIRED)
    if (d[k] === undefined || d[k] === '' || d[k].length === 0) fail(card, `missing "${k}"`);
  if (d.id && d.id !== card.file.replace(/\.md$/, ''))
    fail(card, `id "${d.id}" must equal the file name`);
  if (d.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id)) fail(card, 'id must be kebab-case');
  if (d.kind && !KINDS.includes(d.kind)) fail(card, `kind must be one of ${KINDS.join(', ')}`);
  if (d.facet && !FACETS.includes(d.facet)) fail(card, `facet must be one of ${FACETS.join(', ')}`);
  if (d.facet && !d.parent) fail(card, 'a facet card needs a parent');
  if (d.verified && !/^\d{4}-\d{2}-\d{2}$/.test(d.verified))
    fail(card, 'verified must be YYYY-MM-DD');
  if (typeof d.summary === 'string' && d.summary.length > 160)
    fail(card, 'summary is over 160 characters');
  for (const t of asList(d.touches))
    if (!layers.layers[t]) fail(card, `touches "${t}" is not a layer in layers.json`);
}

function checkBody(card) {
  const lines = card.text.split(/\r?\n/).length;
  if (lines > MAX_LINES) fail(card, `${lines} lines, limit is ${MAX_LINES}; split by facet`);
  const bytes = Buffer.byteLength(card.text, 'utf8');
  if (bytes > MAX_BYTES)
    fail(card, `${bytes} bytes, limit is ${MAX_BYTES}; trim or split by facet`);
  if (/^\s*\|/m.test(card.body))
    fail(card, 'uses a markdown table; use a list (tables get padded and break edits)');
  for (const s of SECTIONS)
    if (section(card.body, s) === null) fail(card, `missing section "## ${s}"`);
  const start = section(card.body, 'Start here');
  if (start && extractPaths(start).length > MAX_START_HERE)
    fail(card, `"Start here" lists more than ${MAX_START_HERE} files; keep only the critical ones`);
}

function checkPaths(card) {
  for (const p of extractPaths(card.body)) {
    if (/[{}]/.test(p)) fail(card, `\`${p}\` uses braces; list each path separately`);
    else if (/:\d+(-\d+)?$/.test(p)) fail(card, `\`${p}\` has a line number; paths only`);
    else if (!matches(p)) fail(card, `\`${p}\` matches no file`);
  }
  for (const n of extractNames(card.body))
    if (!nameExists(n)) fail(card, `\`${n}\` is not a file name anywhere in the repo`);
  for (const p of asList(card.data.owns))
    if (!matches(p.replace(/^!/, ''))) fail(card, `owns "${p}" matches no file`);
}

function checkLinks(valid) {
  const ids = new Set(valid.map((c) => c.data.id));
  const aliasOwner = new Map();
  for (const c of valid) {
    for (const r of asList(c.data.related))
      if (!ids.has(r)) fail(c, `related "${r}" is not a card id`);
    if (c.data.parent && !ids.has(c.data.parent))
      fail(c, `parent "${c.data.parent}" is not a card id`);
    if (c.data.parent === c.data.id) fail(c, 'parent cannot be itself');
    for (const a of asList(c.data.aliases).map((x) => x.toLowerCase())) {
      if (ids.has(a) && a !== c.data.id) fail(c, `alias "${a}" is the id of another card`);
      if (aliasOwner.has(a) && aliasOwner.get(a) !== c.data.id)
        fail(c, `alias "${a}" is also used by ${aliasOwner.get(a)}`);
      aliasOwner.set(a, c.data.id);
    }
  }
}

function checkOverlap(owners) {
  const seen = new Set();
  for (const f of files) {
    const ids = owners(f);
    const key = ids.join(' and ');
    if (ids.length > 1 && !seen.has(key)) {
      seen.add(key);
      fail(null, `${f} is owned by ${key}; narrow one card's owns so each file has one card`);
    }
  }
}

function checkGenerated(valid) {
  const norm = (s) => s.replace(/\r\n/g, '\n');
  for (const [file, expected] of Object.entries(renderLayers(valid, layers))) {
    const actual = fs.existsSync(file) ? norm(fs.readFileSync(file, 'utf8')) : null;
    if (actual !== expected)
      fail(null, `${file.split('code-map/')[1]} is out of date; run npm run code-map:build`);
  }
  for (const [name, cfg] of Object.entries(layers.layers))
    for (const r of cfg.roots)
      if (!matches(r)) fail(null, `layers.json: ${name} root "${r}" matches no file`);
}

function checkCoverage(valid, owners) {
  const baseline = new Set(JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')).unmapped);
  const unmapped = new Set(findUnmappedUnits(files, valid, layers));
  const units = new Set(listUnits(files, layers));
  const rebase = 'run npm run code-map:build -- --write-baseline';
  for (const u of unmapped) {
    if (baseline.has(u)) continue;
    const loose = unownedFiles(u, files, owners);
    const shown =
      loose.slice(0, 3).join(', ') + (loose.length > 3 ? `, +${loose.length - 3} more` : '');
    fail(null, `${u} has files no card owns (${shown}). Add them to a card's owns, or add a card`);
  }
  for (const u of baseline) {
    if (!units.has(u)) fail(null, `baseline lists ${u}, which no longer exists; ${rebase}`);
    else if (!unmapped.has(u)) fail(null, `${u} is now fully owned by cards; ${rebase}`);
  }
}

for (const card of cards) {
  if (card.error) fail(card, card.error);
  else {
    checkFields(card);
    checkBody(card);
    checkPaths(card);
  }
}
const valid = cards.filter((c) => !c.error);
const seen = new Set();
for (const c of valid) {
  if (seen.has(c.data.id)) fail(c, `duplicate id "${c.data.id}"`);
  seen.add(c.data.id);
}
const owners = ownedBy(valid);
checkLinks(valid);
checkOverlap(owners);
checkGenerated(valid);
checkCoverage(valid, owners);

if (errors.length) {
  console.error(`code-map check failed (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`code-map check passed: ${valid.length} cards`);
