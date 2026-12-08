#!/usr/bin/env node
/**
 * Regenerates .agents/code-map/INDEX.md and layers/*.md from the cards.
 *
 *   node tools/code-map/build.mjs                  # rewrite generated files
 *   node tools/code-map/build.mjs --write-baseline # also rewrite coverage-baseline.json
 *
 * The baseline lists feature folders that have no card yet. It only shrinks:
 * run with --write-baseline after adding cards, never to hide a new folder.
 */
import fs from 'node:fs';
import path from 'node:path';
import { BASELINE_PATH, listRepoFiles, loadCards, loadLayers } from './lib.mjs';
import { renderLayers } from './render.mjs';
import { findUnmappedUnits } from './coverage.mjs';

const layers = loadLayers();
const cards = loadCards().filter((c) => !c.error);

for (const [file, text] of Object.entries(renderLayers(cards, layers))) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}
console.log(
  `code-map: wrote INDEX.md and ${Object.keys(layers.layers).length} layer files (${cards.length} cards)`
);

if (process.argv.includes('--write-baseline')) {
  const unmapped = findUnmappedUnits(listRepoFiles(), cards, layers);
  fs.writeFileSync(BASELINE_PATH, `${JSON.stringify({ unmapped }, null, 2)}\n`);
  console.log(`code-map: baseline now lists ${unmapped.length} folders without a card`);
}
