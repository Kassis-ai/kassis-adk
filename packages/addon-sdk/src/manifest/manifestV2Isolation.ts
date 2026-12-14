/**
 * Addon isolation: which tables an addon may read, write or change, and which host container
 * services it may resolve. The validator rules here run beside manifestV2Rules; the two
 * resolvers are what a host enforces at run time, so the host and the kit read one meaning.
 */
import { createKadkIssue, type KadkIssue } from '../codes/kadkCodes.js';

type ManifestRecord = Readonly<Record<string, unknown>>;

type Entry = { readonly value: string; readonly path: string };

/** Host enforcement modes for database access and host services. `enforce` is the default. */
export type AddonIsolationMode = 'enforce' | 'log' | 'off';

/** Table names by access level. A table outside all three lists is refused. */
export interface ManifestTableAccess {
  /** `database.ownedTables` plus `legacyTables` names and renames: read, write and DDL. */
  readonly owned: readonly string[];
  /** `database.writeAccess` tables not owned: read and row writes, never DDL. */
  readonly write: readonly string[];
  /** `database.readAccess` tables not owned or granted for writes: read only. */
  readonly read: readonly string[];
}

function isRecord(value: unknown): value is ManifestRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function recordOf(value: unknown): ManifestRecord {
  return isRecord(value) ? value : {};
}

function stringEntries(list: unknown, basePath: string): Entry[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((value: unknown, index) =>
    typeof value === 'string' && value.length > 0 ? [{ value, path: `${basePath}[${index}]` }] : []
  );
}

function fieldEntries(list: unknown, field: string, basePath: string): Entry[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: unknown, index) => {
    const value = isRecord(item) ? item[field] : undefined;
    return typeof value === 'string' && value.length > 0
      ? [{ value, path: `${basePath}[${index}].${field}` }]
      : [];
  });
}

function writeGrantEntries(database: ManifestRecord): Entry[] {
  return fieldEntries(database['writeAccess'], 'table', 'database.writeAccess');
}

/**
 * Resolves `database` and `legacyTables` into the three access levels the host enforces.
 * Reads the manifest defensively, so a host can call it on any stored manifest.
 */
export function manifestTableAccess(manifest: unknown): ManifestTableAccess {
  const root = recordOf(manifest);
  const database = recordOf(root['database']);
  const owned = new Set(stringEntries(database['ownedTables'], '').map((entry) => entry.value));
  for (const field of ['tableName', 'newName']) {
    for (const entry of fieldEntries(root['legacyTables'], field, '')) owned.add(entry.value);
  }
  const write = new Set(
    writeGrantEntries(database)
      .map((entry) => entry.value)
      .filter((table) => !owned.has(table))
  );
  const read = new Set(
    stringEntries(database['readAccess'], '')
      .map((entry) => entry.value)
      .filter((table) => !owned.has(table) && !write.has(table))
  );
  return { owned: [...owned], write: [...write], read: [...read] };
}

/**
 * The host services the manifest declares, or `null` when `hostServices` is absent. Under
 * `enforce` the host treats `null` as an empty list; under `log` it warns for every name.
 */
export function manifestHostServices(manifest: unknown): readonly string[] | null {
  const list = recordOf(manifest)['hostServices'];
  if (!Array.isArray(list)) return null;
  return [...new Set(stringEntries(list, '').map((entry) => entry.value))];
}

function duplicateIssues(entries: Entry[], listPath: string): KadkIssue[] {
  const seen = new Set<string>();
  return entries.flatMap((entry) => {
    const repeated = seen.has(entry.value);
    seen.add(entry.value);
    return repeated ? [createKadkIssue('KADK-116', listPath, { value: entry.value })] : [];
  });
}

/** KADK-322: each table is declared at one access level only. */
function overlapIssues(database: ManifestRecord): KadkIssue[] {
  const levels: ReadonlyArray<readonly [string, Entry[]]> = [
    ['database.ownedTables', stringEntries(database['ownedTables'], 'database.ownedTables')],
    ['database.writeAccess', writeGrantEntries(database)],
    ['database.readAccess', stringEntries(database['readAccess'], 'database.readAccess')],
  ];
  const issues: KadkIssue[] = [];
  levels.forEach(([, entries], index) => {
    for (const [other, earlier] of levels.slice(0, index)) {
      const names = new Set(earlier.map((entry) => entry.value));
      for (const entry of entries.filter((item) => names.has(item.value))) {
        issues.push(createKadkIssue('KADK-322', entry.path, { value: entry.value, other }));
      }
    }
  });
  return issues;
}

function tierTwoIssues(manifest: ManifestRecord, database: ManifestRecord): KadkIssue[] {
  const issues: KadkIssue[] = [];
  if (Object.prototype.hasOwnProperty.call(database, 'writeAccess')) {
    issues.push(createKadkIssue('KADK-321', 'database.writeAccess'));
  }
  if (Object.prototype.hasOwnProperty.call(manifest, 'hostServices')) {
    issues.push(createKadkIssue('KADK-225', 'hostServices'));
  }
  return issues;
}

/** Manifest rules for `database.writeAccess`, the access levels, and `hostServices`. */
export function checkManifestIsolationRules(manifest: ManifestRecord): KadkIssue[] {
  const database = recordOf(manifest['database']);
  return [
    ...duplicateIssues(writeGrantEntries(database), 'database.writeAccess'),
    ...duplicateIssues(stringEntries(manifest['hostServices'], 'hostServices'), 'hostServices'),
    ...overlapIssues(database),
    ...(manifest['tier'] === 2 ? tierTwoIssues(manifest, database) : []),
  ];
}
