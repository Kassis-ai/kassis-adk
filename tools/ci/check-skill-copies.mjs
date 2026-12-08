/**
 * The same agent skills are installed for Cursor, other agents, and GitHub.
 * Fail when .cursor/skills, .agents/skills, and .github/skills differ.
 *
 *   node tools/ci/check-skill-copies.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = ['.cursor/skills', '.agents/skills', '.github/skills'];

function listFiles(dir, base = '') {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const rel = base ? `${base}/${name}` : name;
    const abs = path.join(dir, name);
    if (fs.statSync(abs).isDirectory()) out.push(...listFiles(abs, rel));
    else out.push(rel.replace(/\\/g, '/'));
  }
  return out.sort();
}

const problems = [];
const canonical = listFiles(ROOTS[0]);
if (canonical.length === 0) problems.push(`${ROOTS[0]} has no skills`);

for (const root of ROOTS.slice(1)) {
  const files = listFiles(root);
  const missing = canonical.filter((f) => !files.includes(f));
  const extra = files.filter((f) => !canonical.includes(f));
  for (const f of missing) problems.push(`${root} is missing ${f}`);
  for (const f of extra) problems.push(`${root} has extra ${f}`);
  for (const f of canonical.filter((name) => files.includes(name))) {
    const a = fs.readFileSync(path.join(ROOTS[0], f), 'utf8').replace(/\r\n/g, '\n');
    const b = fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
    if (a !== b) problems.push(`${root}/${f} differs from ${ROOTS[0]}/${f}`);
  }
}

if (problems.length > 0) {
  console.error(`skill copies check failed (${problems.length}):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(`skill copies OK (${canonical.length} files, ${ROOTS.length} trees)`);
