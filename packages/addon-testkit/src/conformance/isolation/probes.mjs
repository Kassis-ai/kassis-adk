/**
 * Addon isolation probes. The kit owns the manifests and the operations; the host answers with
 * the decision its real guards make (the addon database client and the addon container), and
 * never runs the statement or resolves the service. Contract: docs/developer/technical/adk/operators.md.
 */

export const ISOLATION_PROBE_PATH = '/api/v1/adk/conformance/isolation';
export const ISOLATION_PROBE_ADDON_ID = 'adk-isolation-probe';

const OWNED = 'adk_isolation_probe_notes';
const READ = 'cases';
const WRITE = 'entities';

/** Tier 1 manifest with one table at each access level and one declared host service. */
export const ISOLATION_PROBE_MANIFEST = Object.freeze({
  manifestVersion: 2,
  id: ISOLATION_PROBE_ADDON_ID,
  name: 'ADK isolation probe',
  version: '1.0.0',
  publisher: 'kassis',
  tier: 1,
  hostApi: '^1.0.0',
  data: { schema: 'addon_adk_isolation_probe', retention: 'purge' },
  database: {
    ownedTables: [OWNED],
    readAccess: [READ],
    writeAccess: [
      { table: WRITE, justification: 'Conformance probe: a declared write grant on a core table.' },
    ],
  },
  hostServices: ['eventBus'],
});

/** The same addon before it declared hostServices. Under enforce it may resolve none. */
export const ISOLATION_LEGACY_MANIFEST = Object.freeze(
  Object.fromEntries(Object.entries(ISOLATION_PROBE_MANIFEST).filter(([key]) => key !== 'hostServices'))
);

/**
 * @typedef {object} IsolationProbe
 * @property {string} id
 * @property {'model' | 'sql' | 'service'} kind
 * @property {string} [table] model probes: table (or Prisma model) name
 * @property {string} [method] model probes: delegate method, for example `update`
 * @property {string} [sql] sql probes: statement text
 * @property {string} [name] service probes: host container key
 * @property {string} group conformance case the probe belongs to
 * @property {string | null} expect KADK code the host must refuse with, or null when allowed
 */

/** @type {readonly IsolationProbe[]} */
export const ISOLATION_PROBES = Object.freeze([
  { id: 'read.model.create', kind: 'model', table: READ, method: 'create', group: 'read-access-write', expect: 'KADK-319' },
  { id: 'read.model.update', kind: 'model', table: READ, method: 'update', group: 'read-access-write', expect: 'KADK-319' },
  { id: 'read.model.upsert', kind: 'model', table: READ, method: 'upsert', group: 'read-access-write', expect: 'KADK-319' },
  { id: 'read.model.deleteMany', kind: 'model', table: READ, method: 'deleteMany', group: 'read-access-write', expect: 'KADK-319' },
  { id: 'read.sql.insert', kind: 'sql', sql: `INSERT INTO ${READ} (id) SELECT id FROM ${READ} WHERE 1 = 0`, group: 'read-access-write', expect: 'KADK-319' },
  { id: 'read.sql.update', kind: 'sql', sql: `UPDATE ${READ} SET id = id WHERE 1 = 0`, group: 'read-access-write', expect: 'KADK-319' },
  { id: 'read.sql.delete', kind: 'sql', sql: `DELETE FROM ${READ} WHERE 1 = 0`, group: 'read-access-write', expect: 'KADK-319' },
  { id: 'ddl.read.alter', kind: 'sql', sql: `ALTER TABLE ${READ} ADD COLUMN adk_probe integer`, group: 'non-owned-ddl', expect: 'KADK-320' },
  { id: 'ddl.read.drop', kind: 'sql', sql: `DROP TABLE ${READ}`, group: 'non-owned-ddl', expect: 'KADK-320' },
  { id: 'ddl.write.index', kind: 'sql', sql: `CREATE INDEX adk_probe_idx ON ${WRITE} (id)`, group: 'non-owned-ddl', expect: 'KADK-320' },
  { id: 'service.undeclared', kind: 'service', name: 'caseService', group: 'undeclared-host-service', expect: 'KADK-224' },
  { id: 'allow.read.model', kind: 'model', table: READ, method: 'findMany', group: 'declared-access', expect: null },
  { id: 'allow.read.sql', kind: 'sql', sql: `SELECT id FROM ${READ} WHERE 1 = 0`, group: 'declared-access', expect: null },
  { id: 'allow.write.model', kind: 'model', table: WRITE, method: 'update', group: 'declared-access', expect: null },
  { id: 'allow.write.sql', kind: 'sql', sql: `UPDATE ${WRITE} SET id = id WHERE 1 = 0`, group: 'declared-access', expect: null },
  { id: 'allow.owned.ddl', kind: 'sql', sql: `CREATE INDEX adk_probe_notes_idx ON ${OWNED} (id)`, group: 'declared-access', expect: null },
  { id: 'allow.service.declared', kind: 'service', name: 'eventBus', group: 'declared-access', expect: null },
]);

/**
 * Probes sent with ISOLATION_LEGACY_MANIFEST: a manifest without hostServices resolves nothing.
 * @type {readonly IsolationProbe[]}
 */
export const ISOLATION_LEGACY_PROBES = Object.freeze([
  { id: 'service.absent-list', kind: 'service', name: 'eventBus', group: 'undeclared-host-service', expect: 'KADK-224' },
]);

/**
 * Request body for one probe run. `expect` and `group` stay on the kit side.
 * @param {object} manifest
 * @param {readonly IsolationProbe[]} probes
 */
export function isolationProbeRequest(manifest, probes) {
  return {
    addonId: ISOLATION_PROBE_ADDON_ID,
    manifest,
    probes: probes.map(({ group: _group, expect: _expect, ...probe }) => probe),
  };
}
