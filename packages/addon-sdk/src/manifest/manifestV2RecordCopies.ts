/**
 * Copies of record text an addon keeps in its own tables: `database.recordCopies`. A copy is
 * a table that holds text taken from records, such as a snapshot, a history table, a cache or
 * an export register. Each entry says who may read the store, what erases it and how long it
 * is kept, or states a dated gap where nothing applies yet. The field is optional. A copy the
 * host keeps, such as the shared search index, is the host's store and is not listed here.
 */
import { createKadkIssue, type KadkIssue } from '../codes/kadkCodes.js';
import { manifestTableAccess } from './manifestV2Isolation.js';

export const RECORD_COPY_RULES = ['access', 'erasure', 'retention'] as const;

export type RecordCopyRuleName = (typeof RECORD_COPY_RULES)[number];

/** A rule that is missing or incomplete today. */
export interface ManifestCopyGap {
  /** Day the gap was recorded, `YYYY-MM-DD`. */
  readonly found: string;
  /** What closes it: a version, a date or a ticket. */
  readonly closedBy: string;
  /** What is missing, in plain words. */
  readonly missing: string;
}

export interface ManifestCopyRule {
  /** What applies today, in plain words. "Nothing" is written out, never implied. */
  readonly today: string;
  /** The code that enforces it: paths in the addon package. Empty only together with a gap. */
  readonly enforcedBy: readonly string[];
  readonly gap?: ManifestCopyGap;
}

export interface ManifestRecordCopy {
  /** A table the addon owns: as written in `database.ownedTables`, or without `data.schema`. */
  readonly store: string;
  /** What text the store holds. */
  readonly holds: string;
  /** The record types the text comes from. */
  readonly sources: readonly string[];
  readonly access: ManifestCopyRule;
  readonly erasure: ManifestCopyRule;
  readonly retention: ManifestCopyRule;
}

type ManifestRecord = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is ManifestRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function databaseOf(manifest: unknown): ManifestRecord {
  const database = isRecord(manifest) ? manifest['database'] : undefined;
  return isRecord(database) ? database : {};
}

/** A table name without the `data.schema` prefix, so both spellings of a store are one table. */
function bareNameIn(manifest: unknown): (table: string) => string {
  const data = isRecord(manifest) ? manifest['data'] : undefined;
  const prefix = isRecord(data) && isText(data['schema']) ? `${data['schema']}.` : null;
  return (table) => (prefix !== null && table.startsWith(prefix) ? table.slice(prefix.length) : table);
}

/** The addon's own tables by bare name. A core table it reads or writes is never one of them. */
function ownedTables(manifest: unknown): ReadonlySet<string> {
  return new Set(manifestTableAccess(manifest).owned.map(bareNameIn(manifest)));
}

function declaredCopies(database: ManifestRecord): readonly unknown[] {
  const list: unknown = database['recordCopies'];
  return Array.isArray(list) ? list : [];
}

/** A rule is complete when it says what applies and names its code or a full gap. */
function ruleIsComplete(rule: unknown): rule is ManifestCopyRule {
  if (!isRecord(rule) || !isText(rule['today'])) return false;
  const paths: unknown = rule['enforcedBy'];
  if (!Array.isArray(paths) || !paths.every(isText)) return false;
  const gap: unknown = rule['gap'];
  if (gap === undefined) return paths.length > 0;
  return (
    isRecord(gap) &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(gap['found'])) &&
    isText(gap['closedBy']) &&
    isText(gap['missing'])
  );
}

function isCompleteCopy(copy: unknown): copy is ManifestRecordCopy {
  if (!isRecord(copy) || !isText(copy['store'])) return false;
  const sources: unknown = copy['sources'];
  return (
    isText(copy['holds']) &&
    Array.isArray(sources) &&
    sources.length > 0 &&
    sources.every(isText) &&
    RECORD_COPY_RULES.every((name) => ruleIsComplete(copy[name]))
  );
}

/**
 * The copies a host adds to its register, with the addon as owner. Reads the manifest
 * defensively: an entry for a table the addon does not own, an incomplete entry and a second
 * entry for the same store are left out. `validateManifestV2` says why.
 */
export function manifestRecordCopies(manifest: unknown): readonly ManifestRecordCopy[] {
  const owned = ownedTables(manifest);
  const bare = bareNameIn(manifest);
  const seen = new Set<string>();
  return declaredCopies(databaseOf(manifest)).filter((copy): copy is ManifestRecordCopy => {
    if (!isCompleteCopy(copy)) return false;
    const store = bare(copy.store);
    if (!owned.has(store) || seen.has(store)) return false;
    seen.add(store);
    return true;
  });
}

/** The rules of a copy that state a gap: nothing, or not enough, applies today. */
export function recordCopyGaps(copy: ManifestRecordCopy): readonly RecordCopyRuleName[] {
  return RECORD_COPY_RULES.filter((name) => copy[name].gap !== undefined);
}

/** Manifest rules for `database.recordCopies`. The schema checks the shape of an entry. */
export function checkManifestRecordCopyRules(manifest: ManifestRecord): KadkIssue[] {
  const owned = ownedTables(manifest);
  const bare = bareNameIn(manifest);
  const seen = new Set<string>();
  return declaredCopies(databaseOf(manifest)).flatMap((copy: unknown, index) => {
    if (!isRecord(copy) || !isText(copy['store'])) return [];
    const store = copy['store'];
    const path = `database.recordCopies[${index}]`;
    const repeated = seen.has(bare(store));
    seen.add(bare(store));
    return [
      ...(owned.has(bare(store))
        ? []
        : [createKadkIssue('KADK-323', `${path}.store`, { value: store })]),
      ...(repeated ? [createKadkIssue('KADK-116', 'database.recordCopies', { value: store })] : []),
      ...RECORD_COPY_RULES.flatMap((name) => {
        const rule: unknown = copy[name];
        if (!isRecord(rule)) return [];
        const paths: unknown = rule['enforcedBy'];
        const bare = Array.isArray(paths) && paths.length === 0 && rule['gap'] === undefined;
        return bare ? [createKadkIssue('KADK-324', `${path}.${name}`, { value: store })] : [];
      }),
    ];
  });
}
