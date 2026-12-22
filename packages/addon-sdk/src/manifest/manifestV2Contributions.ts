/**
 * Manifest rules for what an addon gives the search agent: per record type, whether its text
 * may be copied into the shared index or sent to a model, and the changes the addon may offer
 * as a draft. The two resolvers are what a host enforces, so the host and the kit read one
 * meaning. Every default is closed: a field left out means no copy, no AI text, no change.
 */
import { createKadkIssue, type KadkIssue } from '../codes/kadkCodes.js';
import {
  MANIFEST_RESOURCE_SENSITIVITY_LEVELS,
  MANIFEST_SEALED_SENSITIVITY_LEVELS,
  MANIFEST_SEARCH_INDEX_MODES,
  type ManifestSearchIndexMode,
} from './manifestV2Catalog.js';
import { addonNamespacePrefixes } from './manifestV2Rules.js';

type ManifestRecord = Readonly<Record<string, unknown>>;

type Entry = { readonly value: string; readonly path: string };

/** How one record type's text may leave the addon. */
export interface ManifestRecordTextPolicy {
  readonly type: string;
  /** `copy`: the host may pull passages. `inPlace`: searched through the addon only. */
  readonly searchIndex: ManifestSearchIndexMode;
  /** True when text of this type may be sent to a model, if the tenant's seal policy agrees. */
  readonly aiText: boolean;
}

/** The change operations a manifest declares. A key in neither list is refused. */
export interface ManifestChangePolicy {
  readonly operations: readonly string[];
  readonly never: readonly string[];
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

/**
 * Text leaves only a type whose level is a known one that is not sealed. A missing level, an
 * unknown one and a known one in other letter case (a stored `MNPI`) all count as sealed.
 */
function isSealed(sensitivity: unknown): boolean {
  const known = MANIFEST_RESOURCE_SENSITIVITY_LEVELS.some((level) => level === sensitivity);
  return !known || MANIFEST_SEALED_SENSITIVITY_LEVELS.some((level) => level === sensitivity);
}

/** `none` closes most, then `inPlace`, then `copy`. */
function moreClosed(left: ManifestSearchIndexMode, right: ManifestSearchIndexMode): ManifestSearchIndexMode {
  const rank = (mode: ManifestSearchIndexMode): number => (mode === 'none' ? 0 : mode === 'inPlace' ? 1 : 2);
  return rank(left) <= rank(right) ? left : right;
}

function indexModeOf(value: unknown): ManifestSearchIndexMode {
  return MANIFEST_SEARCH_INDEX_MODES.find((mode) => mode === value) ?? 'none';
}

/**
 * The text policy of every declared record type, one row per type. Reads the manifest
 * defensively: a sealed type never resolves to `copy` or to AI text, whatever the stored
 * manifest says, and a type listed twice gets the most closed reading of its entries.
 */
export function manifestRecordTextPolicy(manifest: unknown): readonly ManifestRecordTextPolicy[] {
  const list = recordOf(manifest)['resourceTypes'];
  if (!Array.isArray(list)) return [];
  const byType = new Map<string, ManifestRecordTextPolicy>();
  for (const item of list as readonly unknown[]) {
    if (!isRecord(item) || typeof item['type'] !== 'string') continue;
    const sealed = isSealed(item['sensitivity']);
    const declared = indexModeOf(item['searchIndex']);
    const row: ManifestRecordTextPolicy = {
      type: item['type'],
      searchIndex: sealed && declared === 'copy' ? 'none' : declared,
      aiText: !sealed && item['aiText'] === true,
    };
    const first = byType.get(row.type);
    byType.set(
      row.type,
      first
        ? {
            type: row.type,
            searchIndex: moreClosed(first.searchIndex, row.searchIndex),
            aiText: first.aiText && row.aiText,
          }
        : row
    );
  }
  return [...byType.values()];
}

/** The declared change operations. A key in both lists counts as never proposed. */
export function manifestChangePolicy(manifest: unknown): ManifestChangePolicy {
  const changes = recordOf(recordOf(manifest)['changes']);
  const never = [...new Set(stringEntries(changes['never'], '').map((entry) => entry.value))];
  const blocked = new Set(never);
  const operations = [
    ...new Set(stringEntries(changes['operations'], '').map((entry) => entry.value)),
  ].filter((key) => !blocked.has(key));
  return { operations, never };
}

function duplicateIssues(entries: Entry[], listPath: string): KadkIssue[] {
  const seen = new Set<string>();
  return entries.flatMap((entry) => {
    const repeated = seen.has(entry.value);
    seen.add(entry.value);
    return repeated ? [createKadkIssue('KADK-116', listPath, { value: entry.value })] : [];
  });
}

function changeIssues(manifest: ManifestRecord, id: string): KadkIssue[] {
  const changes = recordOf(manifest['changes']);
  const operations = stringEntries(changes['operations'], 'changes.operations');
  const never = stringEntries(changes['never'], 'changes.never');
  const prefixes = addonNamespacePrefixes(id);
  const label = prefixes.map((prefix) => `'${prefix}'`).join(' or ');
  const offered = new Set(operations.map((entry) => entry.value));
  return [
    ...[...operations, ...never]
      .filter((entry) => !prefixes.some((prefix) => entry.value.startsWith(prefix)))
      .map((entry) =>
        createKadkIssue('KADK-130', entry.path, { value: entry.value, prefixes: label })
      ),
    ...duplicateIssues(operations, 'changes.operations'),
    ...duplicateIssues(never, 'changes.never'),
    ...never
      .filter((entry) => offered.has(entry.value))
      .map((entry) => createKadkIssue('KADK-131', entry.path, { value: entry.value })),
  ];
}

/**
 * KADK-132: a sealed record type neither copies its text nor sends it to a model. A type
 * that states no level is read as sealed, so the check and the host agree.
 */
function sealedTextIssues(manifest: ManifestRecord): KadkIssue[] {
  const list = manifest['resourceTypes'];
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: unknown, index) => {
    if (!isRecord(item) || !isSealed(item['sensitivity'])) return [];
    const stated: unknown = item['sensitivity'];
    const level = typeof stated === 'string' ? stated : 'not declared';
    const fields = [
      ...(item['searchIndex'] === 'copy' ? ['searchIndex'] : []),
      ...(item['aiText'] === true ? ['aiText'] : []),
    ];
    return fields.map((field) =>
      createKadkIssue('KADK-132', `resourceTypes[${index}].${field}`, { level })
    );
  });
}

/** Manifest rules for `changes`, `resourceTypes[].searchIndex` and `resourceTypes[].aiText`. */
export function checkManifestContributionRules(manifest: ManifestRecord, id: string): KadkIssue[] {
  return [...changeIssues(manifest, id), ...sealedTextIssues(manifest)];
}
