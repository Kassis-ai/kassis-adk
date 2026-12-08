/**
 * Stores BRD bytes under brd/ and writes brd/order.json when the check passes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { extractBrdText } from './extractText.ts';
import {
  acceptedExtension,
  assessBrdDirectory,
  brdIssue,
  brdReport,
  safeBrdName,
  unreadableReason,
  type BrdOrderDocument,
  type BrdOrderReport,
} from './brdRead.ts';

export type { BrdOrderDocument, BrdOrderIssue, BrdOrderReport } from './brdRead.ts';

export interface BrdFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

export function inspectBrdOrder(dir: string): BrdOrderReport {
  return assessBrdDirectory(dir);
}

function applyOrder(
  documents: readonly BrdOrderDocument[],
  ids: readonly string[] | undefined
): BrdOrderDocument[] | null {
  if (!ids || ids.length === 0) return [...documents];
  const known = new Map(documents.map((doc) => [doc.id, doc]));
  if (ids.length !== documents.length || new Set(ids).size !== ids.length) return null;
  const ordered: BrdOrderDocument[] = [];
  for (const id of ids) {
    const doc = known.get(id);
    if (!doc) return null;
    ordered.push(doc);
  }
  return ordered;
}

export function stageBrdFiles(dir: string, files: readonly BrdFile[]): BrdOrderReport {
  const issues = [];
  const staged: { name: string; bytes: Uint8Array }[] = [];
  for (const file of files) {
    const name = safeBrdName(file.name);
    if (!name || !acceptedExtension(name)) {
      issues.push(brdIssue('BRD-TYPE', `${file.name} is not a BRD (.md, .txt, .pdf, .docx)`, file.name));
      continue;
    }
    staged.push({ name, bytes: file.bytes });
  }
  if (issues.length > 0) return brdReport(issues);
  const folder = path.join(dir, 'brd');
  fs.mkdirSync(folder, { recursive: true });
  for (const file of staged) fs.writeFileSync(path.join(folder, file.name), file.bytes);
  return inspectBrdOrder(dir);
}

export function confirmBrdOrder(dir: string, ids?: readonly string[]): BrdOrderReport {
  const inspected = inspectBrdOrder(dir);
  const orderPath = path.join(dir, 'brd', 'order.json');
  if (!inspected.ok) {
    if (fs.existsSync(orderPath)) fs.rmSync(orderPath);
    return inspected;
  }
  const documents = applyOrder(inspected.documents, ids);
  if (!documents) {
    if (fs.existsSync(orderPath)) fs.rmSync(orderPath);
    return brdReport([brdIssue('BRD-ORDER', 'the order must list each document once')]);
  }
  const body = {
    confirmed: true,
    documents: documents.map((doc) => ({ id: doc.id, file: doc.file, supersedes: doc.supersedes })),
  };
  fs.mkdirSync(path.dirname(orderPath), { recursive: true });
  fs.writeFileSync(orderPath, `${JSON.stringify(body, null, 2)}\n`);
  return { ...inspected, documents };
}

export function loadOrderedBrd(
  dir: string
): { ok: true; documents: { id: string; file: string; text: string }[] } | { ok: false; reason: string } {
  const orderPath = path.join(dir, 'brd', 'order.json');
  if (!fs.existsSync(orderPath)) return { ok: false, reason: 'Confirm brd/order.json first.' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(orderPath, 'utf8')) as unknown;
  } catch {
    return { ok: false, reason: 'brd/order.json is not a confirmed order' };
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { documents?: unknown }).documents)) {
    return { ok: false, reason: 'brd/order.json is not a confirmed order' };
  }
  const documents: { id: string; file: string; text: string }[] = [];
  for (const row of (parsed as { documents: unknown[] }).documents) {
    if (!row || typeof row !== 'object') return { ok: false, reason: 'brd/order.json is not a confirmed order' };
    const id = (row as { id?: unknown }).id;
    const file = (row as { file?: unknown }).file;
    if (typeof id !== 'string' || typeof file !== 'string' || safeBrdName(file) !== file) {
      return { ok: false, reason: 'brd/order.json is not a confirmed order' };
    }
    const full = path.join(dir, 'brd', file);
    if (!fs.existsSync(full)) return { ok: false, reason: `${file} is unreadable` };
    const extracted = extractBrdText(file, fs.readFileSync(full));
    if ('error' in extracted) return { ok: false, reason: unreadableReason(file, extracted.error) };
    documents.push({ id, file, text: extracted.text });
  }
  if (documents.length === 0) return { ok: false, reason: 'no documents' };
  return { ok: true, documents };
}
