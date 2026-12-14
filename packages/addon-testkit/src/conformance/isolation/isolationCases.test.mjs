import { validateManifestV2 } from '@kassis/addon-sdk';

import { isolationCases } from './cases.mjs';
import { answerIsolationProbes } from './fakeHostAnswers.test-support.mjs';
import {
  ISOLATION_LEGACY_MANIFEST,
  ISOLATION_LEGACY_PROBES,
  ISOLATION_PROBE_MANIFEST,
  ISOLATION_PROBES,
  isolationProbeRequest,
} from './probes.mjs';

/** @param {unknown} body */
async function* requestOf(body) {
  yield JSON.stringify(body);
}

/** @param {import('./fakeHostAnswers.test-support.mjs').FakeIsolationOptions} [options] */
async function snapshotFor(options = {}) {
  const run = async (manifest, probes) => ({
    status: 200,
    parsed: await answerIsolationProbes(requestOf(isolationProbeRequest(manifest, probes)), options),
  });
  return {
    isolation: {
      declared: await run(ISOLATION_PROBE_MANIFEST, ISOLATION_PROBES),
      legacy: await run(ISOLATION_LEGACY_MANIFEST, ISOLATION_LEGACY_PROBES),
      anonymous: { status: 401 },
    },
  };
}

/** @param {ReturnType<typeof isolationCases>} cases */
function statusById(cases) {
  return Object.fromEntries(cases.map((row) => [row.id, row.status]));
}

describe('isolation conformance cases', () => {
  it('sends manifests the SDK accepts', () => {
    expect(validateManifestV2(ISOLATION_PROBE_MANIFEST).issues).toEqual([]);
    expect(validateManifestV2(ISOLATION_LEGACY_MANIFEST).issues).toEqual([]);
  });

  it('does not send the expected answers to the host', () => {
    const body = isolationProbeRequest(ISOLATION_PROBE_MANIFEST, ISOLATION_PROBES);
    for (const probe of body.probes) {
      expect(probe).not.toHaveProperty('expect');
      expect(probe).not.toHaveProperty('group');
    }
  });

  it('passes a host that enforces the contract', async () => {
    const cases = isolationCases(await snapshotFor());
    expect(cases.filter((row) => row.status !== 'ok')).toEqual([]);
  });

  it('fails a host that lets an addon write a readAccess table', async () => {
    const cases = isolationCases(await snapshotFor({ allowReadAccessWrites: true }));
    const row = cases.find((item) => item.id === 'isolation.read-access-write');
    expect(row?.status).toBe('fail');
    expect(row?.detail).toContain('read.sql.update: allowed, expected KADK-319');
    expect(statusById(cases)['isolation.declared-access']).toBe('ok');
  });

  it('fails a host that runs DDL on a table the addon does not own', async () => {
    const cases = isolationCases(await snapshotFor({ allowDdl: true }));
    expect(statusById(cases)['isolation.non-owned-ddl']).toBe('fail');
    expect(statusById(cases)['isolation.read-access-write']).toBe('ok');
  });

  it('fails a host that resolves services from one global list', async () => {
    const cases = isolationCases(await snapshotFor({ globalServiceList: true }));
    const row = cases.find((item) => item.id === 'isolation.undeclared-host-service');
    expect(row?.status).toBe('fail');
    expect(row?.detail).toContain('service.undeclared');
    expect(row?.detail).toContain('service.absent-list');
  });

  it('fails a host that refuses everything', async () => {
    const cases = isolationCases(await snapshotFor({ refuseAll: true }));
    expect(statusById(cases)['isolation.declared-access']).toBe('fail');
  });

  it('fails a host in log mode even though nothing is refused wrongly', async () => {
    const cases = isolationCases(await snapshotFor({ databaseMode: 'log' }));
    const status = statusById(cases);
    expect(status['isolation.mode']).toBe('fail');
    expect(status['isolation.read-access-write']).toBe('fail');
  });

  it('fails when the probe endpoint is missing or open without a token', () => {
    const missing = { status: 404, parsed: null };
    const cases = isolationCases({
      isolation: { declared: missing, legacy: missing, anonymous: { status: 404 } },
    });
    expect(cases.every((row) => row.status === 'fail')).toBe(true);
  });
});
