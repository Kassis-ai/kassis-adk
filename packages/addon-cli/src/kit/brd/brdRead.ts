/**
 * Reads brd/ and proposes one order. First matching signal wins:
 * supersede, then version, then date, then file name.
 */
import fs from 'node:fs';
import path from 'node:path';
import { extractBrdText } from './extractText.ts';

const ALLOWED = new Set(['.md', '.txt', '.pdf', '.docx']);
const STOP_WORDS = new Set(['the', 'a', 'an', 'this', 'that', 'document', 'doc']);

export interface BrdOrderIssue {
  readonly code: string;
  readonly message: string;
  readonly file: string;
}

export interface BrdOrderDocument {
  readonly id: string;
  readonly file: string;
  readonly supersedes: string | null;
  readonly version: string | null;
  readonly date: string | null;
  readonly role: 'base' | 'amendment';
}

export interface BrdOrderReport {
  readonly ok: boolean;
  readonly reason: string;
  readonly issues: readonly BrdOrderIssue[];
  readonly documents: readonly BrdOrderDocument[];
}

interface ParsedBrd {
  readonly id: string;
  readonly file: string;
  readonly supersedes: string | null;
  readonly version: string | null;
  readonly date: string | null;
}

export function brdIssue(code: string, message: string, file = ''): BrdOrderIssue {
  return { code, message, file };
}

export function unreadableReason(file: string, error: string): string {
  if (error === 'picture') {
    return `${file} is unreadable. It is a picture of the page, so paste the text or export a PDF where the words can be selected.`;
  }
  return `${file} is unreadable`;
}

export function brdReport(
  issues: readonly BrdOrderIssue[],
  documents: readonly BrdOrderDocument[] = []
): BrdOrderReport {
  return { ok: issues.length === 0, reason: issues[0]?.message ?? '', issues, documents };
}

export function safeBrdName(name: string): string | null {
  const base = path.basename(name);
  if (base !== name || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(base)) return null;
  return base;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

function firstLine(text: string): string {
  const line = text.split(/\r?\n/).find((item) => item.trim().length > 0) ?? '';
  return line.replace(/^#+\s*/, '').trim();
}

function matchVersion(value: string): string | null {
  const labeled = value.match(/\bversion\s*[:=]?\s*v?(\d+(?:\.\d+)*)/i);
  if (labeled?.[1]) return labeled[1];
  const terse = value.match(/\bv(\d+(?:\.\d+)*)\b/i);
  return terse?.[1] ?? null;
}

function matchDate(value: string): string | null {
  const match = value.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (!match?.[1]) return null;
  const date = match[1];
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === date ? date : null;
}

function supersedesOf(text: string): string | null {
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/\b(?:supersedes|replaces)\s+([A-Za-z0-9][A-Za-z0-9._-]*)/i);
    if (!match?.[1] || STOP_WORDS.has(match[1].toLowerCase())) continue;
    return match[1];
  }
  return null;
}

function idOf(text: string, file: string): string {
  const match = text.match(/^(?:document\s+)?id\s*:\s*([A-Za-z0-9][A-Za-z0-9._-]*)/im);
  if (match?.[1]) return match[1];
  return file.replace(/\.[^.]+$/, '');
}

function compareVersion(left: string, right: string): number {
  const a = left.split('.').map((part) => Number(part));
  const b = right.split('.').map((part) => Number(part));
  const count = Math.max(a.length, b.length);
  for (let index = 0; index < count; index += 1) {
    const delta = (a[index] ?? 0) - (b[index] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

function compareAmendments(left: ParsedBrd, right: ParsedBrd): number {
  if (left.version && right.version && left.version !== right.version) {
    return compareVersion(left.version, right.version);
  }
  if (left.date && right.date && left.date !== right.date) return left.date < right.date ? -1 : 1;
  return left.file.localeCompare(right.file);
}

function propose(parsed: readonly ParsedBrd[]): ParsedBrd[] {
  const roots = parsed.filter((doc) => !doc.supersedes);
  const root = roots[0];
  if (!root || roots.length !== 1) return [];
  const ordered = [root];
  const placed = new Set([root.id]);
  while (placed.size < parsed.length) {
    const next = parsed
      .filter((doc) => doc.supersedes && placed.has(doc.supersedes) && !placed.has(doc.id))
      .sort(compareAmendments);
    if (next.length === 0) break;
    for (const doc of next) {
      ordered.push(doc);
      placed.add(doc.id);
    }
  }
  return ordered;
}

function readParsed(dir: string): { issues: BrdOrderIssue[]; parsed: ParsedBrd[] } {
  const folder = path.join(dir, 'brd');
  if (!fs.existsSync(folder)) return { issues: [brdIssue('BRD-EMPTY', 'no documents')], parsed: [] };
  const names = fs
    .readdirSync(folder)
    .filter((name) => name !== 'order.json')
    .sort((left, right) => left.localeCompare(right));
  if (names.length === 0) return { issues: [brdIssue('BRD-EMPTY', 'no documents')], parsed: [] };
  const issues: BrdOrderIssue[] = [];
  const parsed: ParsedBrd[] = [];
  for (const file of names) {
    if (!ALLOWED.has(extensionOf(file))) {
      issues.push(brdIssue('BRD-TYPE', `${file} is not a BRD (.md, .txt, .pdf, .docx)`, file));
      continue;
    }
    const extracted = extractBrdText(file, fs.readFileSync(path.join(folder, file)));
    if ('error' in extracted) {
      issues.push(brdIssue('BRD-UNREADABLE', unreadableReason(file, extracted.error), file));
      continue;
    }
    const title = firstLine(extracted.text);
    parsed.push({
      id: idOf(extracted.text, file),
      file,
      supersedes: supersedesOf(extracted.text),
      version: matchVersion(title) ?? matchVersion(file),
      date: matchDate(title) ?? matchDate(file),
    });
  }
  return { issues, parsed };
}

function structuralIssues(parsed: readonly ParsedBrd[]): BrdOrderIssue[] {
  const issues: BrdOrderIssue[] = [];
  const ids = new Set<string>();
  for (const doc of parsed) {
    if (ids.has(doc.id)) issues.push(brdIssue('BRD-ID', `two files share id ${doc.id}`, doc.file));
    ids.add(doc.id);
  }
  for (const doc of parsed) {
    if (doc.supersedes && !ids.has(doc.supersedes)) {
      issues.push(brdIssue('BRD-MISSING', `amendment names missing document ${doc.supersedes}`, doc.file));
    }
  }
  const versions = new Map<string, string>();
  for (const doc of parsed) {
    if (!doc.version) continue;
    if (versions.has(doc.version)) issues.push(brdIssue('BRD-VERSION', `two files share version ${doc.version}`, doc.file));
    else versions.set(doc.version, doc.file);
  }
  const byId = new Map(parsed.map((doc) => [doc.id, doc]));
  for (const doc of parsed) {
    if (!doc.supersedes || !doc.date) continue;
    const earlier = byId.get(doc.supersedes);
    if (earlier?.date && doc.date < earlier.date) {
      issues.push(brdIssue('BRD-DATE', `dates run backwards along ${doc.file} to ${earlier.file}`, doc.file));
    }
  }
  const roots = parsed.filter((doc) => !doc.supersedes || !ids.has(doc.supersedes));
  if (roots.length !== 1) issues.push(brdIssue('BRD-BASE', 'no single base'));
  return issues;
}

function toDocuments(rows: readonly ParsedBrd[], baseId: string | null): BrdOrderDocument[] {
  return rows.map((doc) => ({
    id: doc.id,
    file: doc.file,
    supersedes: doc.supersedes,
    version: doc.version,
    date: doc.date,
    role: baseId === null ? (doc.supersedes ? 'amendment' : 'base') : doc.id === baseId ? 'base' : 'amendment',
  }));
}

export function assessBrdDirectory(dir: string): BrdOrderReport {
  const { issues, parsed } = readParsed(dir);
  const ordered = propose(parsed);
  const documents = toDocuments(ordered.length === parsed.length ? ordered : parsed, ordered[0]?.id ?? null);
  const blocked = issues.filter((item) => item.code === 'BRD-UNREADABLE' || item.code === 'BRD-TYPE');
  if (blocked.length > 0) return brdReport(blocked, documents);
  if (issues.length > 0) return brdReport(issues, documents);
  const problems = structuralIssues(parsed);
  if (problems.length > 0) return brdReport(problems, documents);
  if (!ordered[0] || ordered.length !== parsed.length) return brdReport([brdIssue('BRD-BASE', 'no single base')], documents);
  return brdReport([], documents);
}

export function acceptedExtension(name: string): boolean {
  return ALLOWED.has(extensionOf(name));
}
