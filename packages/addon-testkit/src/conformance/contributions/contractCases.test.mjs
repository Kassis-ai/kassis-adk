import http from 'node:http';

import { HOST_FEATURE_IDS, getKadkCode, validateManifestV2 } from '@kassis/addon-sdk';

import { contractCases } from './cases.mjs';
import { answerContractProbes } from './fakeHostAnswers.test-support.mjs';
import {
  CONTRACT_PROBE_MANIFEST,
  CONTRACT_PROBE_PATH,
  CONTRACT_PROBES,
  contractProbeRequest,
} from './probes.mjs';
import { loadContractSnapshot } from './snapshot.mjs';

const METHODS = [
  'ctx.capabilities.consumeFor',
  'ctx.extend.registerChangeOperation',
  'ctx.extend.registerIndexText',
  'ctx.extend.registerOutcomeCounts',
];

/**
 * @param {readonly string[]} declared
 * @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} [options]
 */
function snapshotFor(declared, options = {}) {
  const answers = Object.fromEntries(
    declared.map((feature) => [
      feature,
      { status: 200, parsed: answerContractProbes(contractProbeRequest(feature), options) },
    ])
  );
  return {
    catalog: {
      status: 200,
      parsed: { facades: METHODS.map((method) => ({ method })), hostFeatures: declared },
    },
    contracts: { declared, answers, anonymous: declared.length > 0 ? { status: 401 } : null },
  };
}

/** @param {ReturnType<typeof contractCases>} cases */
function statusById(cases) {
  return Object.fromEntries(cases.map((row) => [row.id, row.status]));
}

/** @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} options */
function failing(options) {
  return contractCases(snapshotFor(HOST_FEATURE_IDS, options))
    .filter((row) => row.status === 'fail')
    .map((row) => row.id);
}

describe('host feature conformance cases', () => {
  it('sends a manifest the SDK accepts and expects only catalogued codes', () => {
    expect(validateManifestV2(CONTRACT_PROBE_MANIFEST).issues).toEqual([]);
    for (const probe of CONTRACT_PROBES) {
      expect(HOST_FEATURE_IDS).toContain(probe.feature);
      if (probe.expect !== null) expect(getKadkCode(probe.expect).code).toBe(probe.expect);
    }
    expect(new Set(CONTRACT_PROBES.map((probe) => probe.id)).size).toBe(CONTRACT_PROBES.length);
  });

  it('covers every feature with a probe the host must allow and one it must refuse', () => {
    for (const feature of HOST_FEATURE_IDS) {
      const probes = CONTRACT_PROBES.filter((probe) => probe.feature === feature);
      expect(probes.some((probe) => probe.expect === null), feature).toBe(true);
      expect(probes.some((probe) => probe.expect !== null), feature).toBe(true);
    }
  });

  it('does not send the expected answers to the host', () => {
    for (const feature of HOST_FEATURE_IDS) {
      for (const probe of contractProbeRequest(feature).probes) {
        expect(probe).not.toHaveProperty('expect');
        expect(probe).not.toHaveProperty('feature');
      }
    }
  });

  it('passes a host that lists no feature, without testing it', () => {
    const cases = contractCases(snapshotFor([]));
    expect(cases.filter((row) => row.status !== 'ok')).toEqual([]);
    expect(cases.map((row) => row.id)).toEqual([
      'contracts.features',
      'contracts.anonymous',
      ...HOST_FEATURE_IDS.map((feature) => `contracts.${feature}`),
    ]);
    expect(cases.find((row) => row.id === 'contracts.changes.operations')?.detail).toContain('not tested');
  });

  it('passes a catalog that has no hostFeatures field', () => {
    const snapshot = snapshotFor([]);
    snapshot.catalog.parsed = { facades: [] };
    expect(contractCases(snapshot).every((row) => row.status === 'ok')).toBe(true);
  });

  it('passes a host that enforces every feature it lists', () => {
    expect(failing({})).toEqual([]);
  });

  it('tests only the features the host lists', () => {
    const status = statusById(contractCases(snapshotFor(['analytics.viewer'], { refuseAll: true })));
    expect(status['contracts.analytics.viewer']).toBe('fail');
    expect(status['contracts.changes.operations']).toBe('ok');
  });

  it('fails a host that runs a handler when no user asked', () => {
    expect(failing({ answerWithoutCaller: true })).toEqual([
      'contracts.analytics.viewer',
      'contracts.capabilities.caller',
      'contracts.changes.batch',
      'contracts.changes.operations',
      'contracts.owners.access',
      'contracts.owners.flagAccess',
      'contracts.records.outsider',
      'contracts.records.viewPermissions',
      'contracts.search.indexText',
      'contracts.search.outcomeCounts',
    ]);
  });

  it('fails a host that copies text of an in-place, sealed or opted-out type', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { copyEverything: true }));
    const row = cases.find((item) => item.id === 'contracts.search.indexText');
    expect(row?.status).toBe('fail');
    expect(row?.detail).toContain('index.register.in-place: allowed, expected KADK-620');
    expect(row?.detail).toContain('index.register.sealed');
    expect(row?.detail).toContain('index.register.opted-out');
  });

  it('fails a host that shows a passage from a stored access decision', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { storedAccessDecision: true }));
    const row = cases.find((item) => item.id === 'contracts.search.indexText');
    expect(row?.detail).toContain('index.show.record-denied');
    expect(row?.detail).toContain('index.show.also-requires-denied');
  });

  it('fails a host that sends text to a model for a type that did not opt in', () => {
    expect(failing({ modelEverything: true })).toEqual(['contracts.search.indexText']);
  });

  it('fails a host that registers an operation without a preview', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { allowNoPreview: true }));
    const row = cases.find((item) => item.id === 'contracts.changes.operations');
    expect(row?.status).toBe('fail');
    expect(row?.detail).toContain('changes.register.no-preview: allowed, expected KADK-228');
  });

  it('fails a host that proposes an operation listed in changes.never', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { ignoreNever: true }));
    const row = cases.find((item) => item.id === 'contracts.changes.operations');
    expect(row?.detail).toContain('changes.register.never');
    expect(row?.detail).toContain('changes.propose.never');
  });

  it('fails a host that applies an unconfirmed, expired, changed or used proposal', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { applyUnconfirmed: true }));
    const detail = cases.find((item) => item.id === 'contracts.changes.operations')?.detail ?? '';
    for (const state of ['unconfirmed', 'expired', 'changed', 'used', 'other-user']) {
      expect(detail).toContain(`changes.apply.${state}`);
    }
  });

  it('fails a host that serves a contributor which does not filter by viewer', () => {
    expect(failing({ serveUnscoped: true })).toEqual(['contracts.analytics.viewer']);
  });

  it('fails a host that accepts a principal issued to another addon', () => {
    expect(failing({ anyPrincipal: true })).toEqual(['contracts.capabilities.caller']);
  });

  it('fails a host that opens a type which lists no view permission', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { openUnlistedTypes: true }));
    const row = cases.find((item) => item.id === 'contracts.records.viewPermissions');
    expect(row?.detail).toContain('records.type.none-listed: allowed, expected KADK-622');
    expect(row?.detail).toContain('records.type.none-listed-all-permissions: allowed');
  });

  it('fails a host that opens a record for an outsider on any path', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { ignoreRecordAccess: true }));
    const detail = cases.find((item) => item.id === 'contracts.records.outsider')?.detail ?? '';
    for (const via of ['open', 'search', 'preview', 'related']) {
      expect(detail).toContain(`records.${via}.outsider: allowed, expected KADK-616`);
    }
  });

  it('fails a host that opens an owner type without a rule', () => {
    expect(failing({ ignoreMissingOwnerRule: true })).toEqual(['contracts.owners.access', 'contracts.owners.flagAccess']);
  });

  it('fails a host that does not tell the owner rule about an edit', () => {
    const cases = contractCases(snapshotFor(HOST_FEATURE_IDS, { ownerActionNotPassed: true }));
    const row = cases.find((item) => item.id === 'contracts.owners.flagAccess');
    expect(row?.detail).toBe('owners.flagAccess.flaggable.edit-by-viewer: allowed, expected KADK-616');
  });

  it('fails a host that refuses everything', () => {
    expect(failing({ refuseAll: true })).toEqual(HOST_FEATURE_IDS.map((feature) => `contracts.${feature}`));
  });

  it('fails a listed feature when the probe endpoint is missing, open, or the method is not in the catalog', () => {
    const snapshot = snapshotFor(['changes.operations']);
    snapshot.contracts.answers['changes.operations'] = { status: 404, parsed: null };
    snapshot.contracts.anonymous = { status: 200 };
    const status = statusById(contractCases(snapshot));
    expect(status['contracts.changes.operations']).toBe('fail');
    expect(status['contracts.anonymous']).toBe('fail');

    const noMethod = snapshotFor(['search.outcomeCounts']);
    noMethod.catalog.parsed.facades = [];
    const row = contractCases(noMethod).find((item) => item.id === 'contracts.search.outcomeCounts');
    expect(row?.detail).toContain('ctx.extend.registerOutcomeCounts is not in the catalog');
  });

  it('fails a catalog whose hostFeatures is not a list of strings', () => {
    const snapshot = snapshotFor([]);
    snapshot.catalog.parsed.hostFeatures = 'changes.operations';
    expect(statusById(contractCases(snapshot))['contracts.features']).toBe('fail');
  });
});

describe('loadContractSnapshot', () => {
  /** @param {(calls: string[]) => Promise<void>} run @param {unknown} hostFeatures */
  async function withHost(hostFeatures, run) {
    /** @type {string[]} */
    const calls = [];
    const server = http.createServer(async (req, res) => {
      let text = '';
      for await (const chunk of req) text += chunk.toString();
      const authed = req.headers.authorization === 'Bearer test-token';
      calls.push(`${req.url} ${authed ? 'token' : 'anonymous'}`);
      res.writeHead(authed ? 200 : 401, { 'content-type': 'application/json' });
      res.end(authed ? JSON.stringify(answerContractProbes(JSON.parse(text))) : '{}');
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = address && typeof address === 'object' ? address.port : 0;
    try {
      const baseUrl = `http://127.0.0.1:${port}`;
      const catalog = { status: 200, parsed: { facades: METHODS.map((method) => ({ method })), hostFeatures } };
      const contracts = await loadContractSnapshot(baseUrl, 'test-token', catalog);
      await run(calls, contractCases({ catalog, contracts }));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  }

  it('does not call a host that lists no feature', async () => {
    await withHost(undefined, async (calls, cases) => {
      expect(calls).toEqual([]);
      expect(cases.every((row) => row.status === 'ok')).toBe(true);
    });
  });

  it('probes each listed feature once, names an unknown id, and checks the endpoint is closed', async () => {
    await withHost(['search.indexText', 'changes.operations', 'future.feature'], async (calls, cases) => {
      expect(calls).toEqual([
        `${CONTRACT_PROBE_PATH} token`,
        `${CONTRACT_PROBE_PATH} token`,
        `${CONTRACT_PROBE_PATH} anonymous`,
      ]);
      expect(cases.filter((row) => row.status !== 'ok')).toEqual([]);
      expect(cases.find((row) => row.id === 'contracts.features')?.detail).toBe(
        'hostFeatures: changes.operations, search.indexText; not known to this kit version and not tested: future.feature'
      );
    });
  });
});
