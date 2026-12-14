/**
 * Test support, not published (tsconfig excludes *.test-support.mjs). A minimal host policy for
 * the isolation probe endpoint, written from the contract and the SDK resolvers, so the tests
 * exercise the probes against the intended semantics rather than an echo of the expectations.
 */
import { manifestHostServices, manifestTableAccess } from '@kassis/addon-sdk';

const WRITE_METHODS = new Set(['create', 'createMany', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany']);

/**
 * @typedef {object} FakeIsolationOptions
 * @property {'enforce' | 'log' | 'off'} [databaseMode]
 * @property {'enforce' | 'log' | 'off'} [hostServicesMode]
 * @property {boolean} [allowReadAccessWrites] the bug the audit found: readAccess writes pass
 * @property {boolean} [allowDdl]
 * @property {boolean} [globalServiceList] resolve any offered service, ignoring hostServices
 * @property {boolean} [refuseAll]
 */

const OFFERED_SERVICES = new Set(['caseService', 'eventBus', 'userService']);

/** @param {string} sql */
function classifySql(sql) {
  const text = sql.trim().replace(/\s+/g, ' ');
  const ddl = /^(?:ALTER TABLE|DROP TABLE|CREATE INDEX \w+ ON|TRUNCATE)\s+(\w+)/i.exec(text);
  if (ddl) return { kind: 'ddl', table: ddl[1] };
  const write = /^(?:INSERT INTO|UPDATE|DELETE FROM)\s+(\w+)/i.exec(text);
  if (write) return { kind: 'write', table: write[1] };
  const read = /\bFROM\s+(\w+)/i.exec(text);
  return { kind: 'read', table: read ? read[1] : '' };
}

/**
 * @param {Record<string, unknown>} probe
 * @param {unknown} manifest
 * @param {FakeIsolationOptions} options
 */
function decide(probe, manifest, options) {
  if (options.refuseAll) return 'KADK-319';
  if (probe.kind === 'service') {
    const declared = manifestHostServices(manifest) ?? [];
    const name = String(probe.name);
    if (!OFFERED_SERVICES.has(name)) return 'KADK-206';
    return options.globalServiceList || declared.includes(name) ? null : 'KADK-224';
  }
  const access = manifestTableAccess(manifest);
  const op =
    probe.kind === 'model'
      ? { kind: WRITE_METHODS.has(String(probe.method)) ? 'write' : 'read', table: String(probe.table) }
      : classifySql(String(probe.sql));
  if (op.kind === 'ddl') return access.owned.includes(op.table) || options.allowDdl ? null : 'KADK-320';
  if (op.kind === 'write' && access.read.includes(op.table)) {
    return options.allowReadAccessWrites ? null : 'KADK-319';
  }
  const known = [...access.owned, ...access.write, ...access.read].includes(op.table);
  return known ? null : 'KADK-308';
}

/** @param {AsyncIterable<Buffer | string>} req */
async function readJson(req) {
  let text = '';
  for await (const chunk of req) text += chunk.toString();
  return JSON.parse(text || '{}');
}

/**
 * Answers one POST to the isolation probe path. Log and off modes never refuse.
 * @param {AsyncIterable<Buffer | string>} req
 * @param {FakeIsolationOptions} [options]
 */
export async function answerIsolationProbes(req, options = {}) {
  const body = await readJson(req);
  const modes = {
    database: options.databaseMode ?? 'enforce',
    hostServices: options.hostServicesMode ?? 'enforce',
  };
  const probes = Array.isArray(body.probes) ? body.probes : [];
  const results = probes.map((probe) => {
    const mode = probe.kind === 'service' ? modes.hostServices : modes.database;
    const code = mode === 'enforce' ? decide(probe, body.manifest, options) : null;
    return { id: probe.id, refused: code !== null, code };
  });
  return { modes, results };
}
