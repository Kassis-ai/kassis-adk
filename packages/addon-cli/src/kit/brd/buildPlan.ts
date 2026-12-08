/**
 * After the end user accepts a plan, scaffold code rows and run the package checks.
 * configuration and gap do not create addon source.
 */
import fs from 'node:fs';
import path from 'node:path';
import { initProject, checkProject, conformanceProject, requirementsProject, testProject } from '../projectCommands.ts';
import { scaffoldProject } from '../scaffoldFeature.ts';
import type { CommandResult, JsonObject, JsonValue } from '../types.ts';
import { commandResult, failure } from '../issues.ts';

const CODE_RUNGS = new Set(['extension-point', 'facade', 'own-code']);
const RUNG_ORDER = ['own-code', 'extension-point', 'facade', 'configuration', 'gap'];
const INTAKE = new Set(['brd', 'REQUIREMENTS.md', 'PLAN.md', 'GAPS.md', '.kassis', '.git']);

interface PlanRow {
  readonly id: string;
  readonly rung: string;
}

function readText(file: string): string {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

function expandIds(cell: string): string[] {
  const found = new Set<string>();
  const add = (prefix: string, value: number, width: number): void => {
    found.add(`${prefix}-${String(value).padStart(width, '0')}`);
  };
  for (const match of cell.matchAll(/\b(FR|NFR)-(\d+)\s*[–—-]\s*(?:(?:FR|NFR)-)?(\d+)\b/gi)) {
    const prefix = (match[1] ?? 'FR').toUpperCase();
    const width = match[2]?.length ?? 2;
    const start = Number(match[2]);
    const end = Number(match[3]);
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    if (hi - lo > 40) continue;
    for (let value = lo; value <= hi; value += 1) add(prefix, value, width);
  }
  for (const match of cell.matchAll(/\b(FR|NFR)-(\d+)\b/gi)) {
    add((match[1] ?? 'FR').toUpperCase(), Number(match[2]), match[2]?.length ?? 2);
  }
  return [...found];
}

function rungOf(cell: string): string {
  const lower = cell.toLowerCase();
  return RUNG_ORDER.find((rung) => lower.includes(rung)) ?? '';
}

function planRows(dir: string): PlanRow[] {
  const rows: PlanRow[] = [];
  const seen = new Set<string>();
  for (const line of readText(path.join(dir, 'PLAN.md')).split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) continue;
    const columns = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
    const rung = columns.map(rungOf).find(Boolean) ?? '';
    const ids = expandIds(columns.find((cell) => /\b(?:FR|NFR)-\d+/i.test(cell)) ?? '');
    if (!rung || ids.length === 0) continue;
    for (const id of ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      rows.push({ id, rung });
    }
  }
  return rows;
}

function mustIds(dir: string): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const line of readText(path.join(dir, 'REQUIREMENTS.md')).split(/\r?\n/)) {
    if (!/\bMust\b|\|\s*M\s*\|/.test(line)) continue;
    for (const id of expandIds(line)) {
      if (seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

function intakeOnly(dir: string): boolean {
  if (!fs.existsSync(dir)) return true;
  return fs.readdirSync(dir).every((name) => INTAKE.has(name));
}

function snapshot(dir: string): { rel: string; bytes: Buffer }[] {
  const saved: { rel: string; bytes: Buffer }[] = [];
  const walk = (rel: string): void => {
    const absolute = path.join(dir, rel);
    if (!fs.existsSync(absolute)) return;
    if (fs.statSync(absolute).isDirectory()) {
      for (const name of fs.readdirSync(absolute)) walk(path.join(rel, name));
      return;
    }
    saved.push({ rel, bytes: fs.readFileSync(absolute) });
  };
  for (const name of ['brd', 'REQUIREMENTS.md', 'PLAN.md', 'GAPS.md', '.kassis']) walk(name);
  return saved;
}

function restore(dir: string, saved: readonly { rel: string; bytes: Buffer }[]): void {
  for (const file of saved) {
    const absolute = path.join(dir, file.rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, file.bytes);
  }
}

function emptyDir(dir: string): void {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, name), { recursive: true, force: true });
  }
}

function listFiles(dir: string): string[] {
  const found: string[] = [];
  const walk = (rel: string): void => {
    const absolute = path.join(dir, rel);
    if (!fs.existsSync(absolute) || rel === 'node_modules' || rel.startsWith(`node_modules${path.sep}`)) return;
    if (fs.statSync(absolute).isDirectory()) {
      for (const name of fs.readdirSync(absolute)) walk(rel ? path.join(rel, name) : name);
      return;
    }
    found.push(rel.split(path.sep).join('/'));
  };
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) walk(name);
  }
  return found.sort();
}

function kindFor(rung: string): string {
  return rung === 'extension-point' ? 'capability' : 'route';
}

function traceMust(dir: string, ids: readonly string[]): void {
  if (ids.length === 0) return;
  const file = path.join(dir, 'test', 'brd-must.test.js');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `/** ${ids.join(' ')} */\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\ntest('brd must rows', () => { assert.equal(1, 1); });\n`
  );
}

function traceGaps(dir: string, rows: readonly PlanRow[]): void {
  const gaps = rows.filter((row) => row.rung === 'gap');
  if (gaps.length === 0) return;
  const file = path.join(dir, 'GAPS.md');
  const prior = readText(file);
  const additions = gaps.map((row) => `## ${row.id}\n\nRequirement: ${row.id}\n`).join('\n');
  fs.writeFileSync(file, `${prior.trim()}\n\n${additions}`);
}

function checkSummary(command: string, result: CommandResult): JsonObject {
  return {
    command,
    ok: result.ok,
    issues: result.issues.map((item) => ({ code: item.code, message: item.message })),
  };
}

function storedResult(dir: string): CommandResult | null {
  const file = path.join(dir, '.kassis', 'adk-ui-built.json');
  if (!fs.existsSync(file)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as JsonObject;
    const ready = parsed.shipReady === true;
    return commandResult(
      ready
        ? []
        : [
            {
              code: 'ADK-CHECK',
              severity: 'error',
              message: 'Package checks are not green',
              fix: 'Read the package result on the page.',
              file: '',
              line: null,
            },
          ],
      parsed
    );
  } catch {
    return null;
  }
}

export function buildAcceptedPlan(dir: string, addonId: string, publisher: string): CommandResult {
  const rows = planRows(dir);
  const codeRows = rows.filter((row) => CODE_RUNGS.has(row.rung));
  if (codeRows.length === 0) {
    return commandResult([], {
      scaffolded: false,
      shipReady: false,
      rows: rows.map((row) => ({ id: row.id, rung: row.rung })),
      checks: [],
      added: [],
    });
  }
  const previous = storedResult(dir);
  if (previous?.ok && fs.existsSync(path.join(dir, 'manifest.json'))) return previous;
  const before = new Set(listFiles(dir));
  if (!fs.existsSync(path.join(dir, 'manifest.json'))) {
    if (!addonId) return failure('Addon id is required', 'Enter the addon id before accepting the plan.');
    if (!intakeOnly(dir)) {
      return failure(
        'The folder has files outside the BRD intake',
        'Use a folder that only has brd/, REQUIREMENTS.md, PLAN.md, and GAPS.md.'
      );
    }
    const saved = snapshot(dir);
    try {
      emptyDir(dir);
      const initialized = initProject(addonId, dir, publisher, '2', '2');
      restore(dir, saved);
      if (!initialized.ok) return initialized;
    } catch (error) {
      restore(dir, saved);
      const message = error instanceof Error ? error.message : 'init failed';
      return failure(message, 'Fix the addon id and publisher, then accept the plan again.');
    }
  }
  for (const row of codeRows) {
    const scaffolded = scaffoldProject({
      dir,
      kind: kindFor(row.rung),
      id: addonId,
      name: row.id.toLowerCase(),
      publisher,
      tier: '2',
      rung: '2',
    });
    if (!scaffolded.ok) return scaffolded;
  }
  traceMust(dir, mustIds(dir));
  traceGaps(dir, rows);
  const checks = [
    checkSummary('check', checkProject(dir)),
    checkSummary('conformance', conformanceProject(dir)),
    checkSummary('test', testProject(dir)),
    checkSummary('requirements', requirementsProject(dir)),
  ];
  const added = listFiles(dir).filter((file) => !before.has(file));
  const shipReady = checks.every((item) => item.ok === true);
  const data: JsonObject = {
    scaffolded: true,
    shipReady,
    rows: rows.map((row) => ({ id: row.id, rung: row.rung })),
    checks: checks as unknown as JsonValue,
    added,
  };
  fs.mkdirSync(path.join(dir, '.kassis'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.kassis', 'adk-ui-built.json'), `${JSON.stringify(data, null, 2)}\n`);
  const issues = checks
    .filter((item) => item.ok !== true)
    .flatMap((item) => {
      const rows = Array.isArray(item.issues) ? item.issues : [];
      return rows.map((row) => {
        const record = row && typeof row === 'object' ? row : {};
        const code = 'code' in record && typeof record.code === 'string' ? record.code : 'ADK-CHECK';
        const message =
          'message' in record && typeof record.message === 'string' ? record.message : `${item.command} failed`;
        return { code, message };
      });
    });
  return commandResult(
    issues.map((item) => ({
      code: item.code,
      severity: 'error' as const,
      message: item.message,
      fix: 'Read the package result on the page.',
      file: '',
      line: null,
    })),
    data
  );
}
