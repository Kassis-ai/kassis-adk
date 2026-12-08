#!/usr/bin/env node
/**
 * From a file to its card, and stale cards.
 *
 *   node tools/code-map/which.mjs <path> [...]   # card that owns each path
 *   node tools/code-map/which.mjs --stale        # cards whose owned files changed after `verified`
 *
 * Run it before finishing a change: every card it names may need an update.
 */
import { execFileSync } from 'node:child_process';
import { asList, loadCards, REPO } from './lib.mjs';
import { ownedBy } from './coverage.mjs';

const cards = loadCards().filter((c) => !c.error);
const args = process.argv.slice(2);

function lastChange(card) {
  const specs = asList(card.data.owns).flatMap((p) => {
    const magic = p.startsWith('!') ? ':(exclude,glob)' : ':(glob)';
    const g = p.replace(/^!/, '');
    return [`${magic}${g}`, `${magic}${g}/**`];
  });
  const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...specs], { cwd: REPO });
  return out.toString().trim();
}

if (args.includes('--stale')) {
  let stale = 0;
  for (const card of cards) {
    const changed = lastChange(card);
    if (changed && changed > card.data.verified) {
      stale += 1;
      console.log(
        `${card.data.id}: verified ${card.data.verified}, code changed ${changed} (${card.rel})`
      );
    }
  }
  console.log(stale ? `${stale} card(s) to re-check` : 'no stale cards');
} else if (args.length === 0) {
  console.error('usage: which.mjs <path> [...] | --stale');
  process.exit(2);
} else {
  const owners = ownedBy(cards);
  for (const raw of args) {
    const file = raw.replace(/\\/g, '/').replace(/^\.\//, '');
    const ids = owners(file);
    console.log(
      `${file}: ${ids.length ? ids.map((id) => `.agents/code-map/features/${id}.md`).join(', ') : 'no card'}`
    );
  }
}
