/**
 * Who may open a declared record type. A type that lists no view permission is open to
 * nobody. The finding is separate from `validateManifestV2`, whose issues refuse a package:
 * an addon published before this rule must still install under host API 1.
 */
import { createKadkIssue, type KadkIssue } from '../codes/kadkCodes.js';

export interface ManifestRecordViewPolicy {
  readonly type: string;
  /** Any one of these opens the type. Empty means nobody. */
  readonly viewPermissions: readonly string[];
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function declaredTypes(manifest: unknown): Array<ManifestRecordViewPolicy & { index: number }> {
  const list = isRecord(manifest) ? manifest['resourceTypes'] : undefined;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: unknown, index) => {
    if (!isRecord(item) || typeof item['type'] !== 'string') return [];
    const listed: unknown = item['viewPermissions'];
    const viewPermissions = Array.isArray(listed)
      ? listed.filter((name): name is string => typeof name === 'string' && name.trim() !== '')
      : [];
    return [{ type: item['type'], viewPermissions, index }];
  });
}

/**
 * The view permissions of every declared record type, as a host must read them: one row per
 * type. A type listed twice keeps only the permissions every entry names, so the reading is
 * never wider than any one entry.
 */
export function manifestRecordViewPolicy(manifest: unknown): readonly ManifestRecordViewPolicy[] {
  const byType = new Map<string, readonly string[]>();
  for (const { type, viewPermissions } of declaredTypes(manifest)) {
    const first = byType.get(type);
    byType.set(type, first ? first.filter((name) => viewPermissions.includes(name)) : viewPermissions);
  }
  return [...byType].map(([type, viewPermissions]) => ({ type, viewPermissions }));
}

/** KADK-133 (a warning) for each record type that nobody can open. */
export function manifestAccessFindings(manifest: unknown): KadkIssue[] {
  return declaredTypes(manifest)
    .filter((entry) => entry.viewPermissions.length === 0)
    .map((entry) =>
      createKadkIssue('KADK-133', `resourceTypes[${entry.index}].viewPermissions`, {
        value: entry.type,
      })
    );
}
