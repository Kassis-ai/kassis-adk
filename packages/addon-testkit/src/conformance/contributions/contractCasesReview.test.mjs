import { HOST_FEATURE_IDS } from '@kassis/addon-sdk';

import { contractCases } from './cases.mjs';
import { answerContractProbes } from './fakeHostAnswers.test-support.mjs';
import { CONTRACT_PROBE_STORED_MANIFEST, CONTRACT_PROBES, contractProbeRequest } from './probes.mjs';

const METHODS = ['ctx.capabilities.consumeFor', 'ctx.extend.registerChangeOperation', 'ctx.extend.registerIndexText', 'ctx.extend.registerOutcomeCounts'];

/**
 * @param {readonly string[]} declared
 * @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} [options]
 * @param {readonly string[]} [listed] what the catalog lists, when it differs from `declared`
 */
function snapshotFor(declared, options = {}, listed = declared) {
  const answers = Object.fromEntries(
    declared.map((feature) => [feature, { status: 200, parsed: answerContractProbes(contractProbeRequest(feature), options) }])
  );
  return {
    catalog: { status: 200, parsed: { facades: METHODS.map((method) => ({ method })), hostFeatures: listed } },
    contracts: { declared, answers, anonymous: declared.length > 0 ? { status: 401 } : null },
  };
}

/** @param {string} feature @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} options */
function detailOf(feature, options) {
  const row = contractCases(snapshotFor(HOST_FEATURE_IDS, options)).find((item) => item.id === `contracts.${feature}`);
  return row?.status === 'fail' ? row.detail : '';
}

/** @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} options */
function failing(options) {
  return contractCases(snapshotFor(HOST_FEATURE_IDS, options)).filter((row) => row.status === 'fail').map((row) => row.id);
}

describe('sealed types in a stored manifest', () => {
  it('sends a stored manifest whose sealed types say copy and aiText', () => {
    const body = contractProbeRequest('search.indexText');
    expect(body.storedManifest).toBe(CONTRACT_PROBE_STORED_MANIFEST);
    const sealed = body.storedManifest.resourceTypes.filter((row) => String(row.sensitivity).toLowerCase() === 'mnpi' && row.searchIndex === 'copy' && row.aiText === true);
    expect(sealed.map((row) => row.sensitivity)).toEqual(['mnpi', 'MNPI']);
    expect(body.probes.filter((probe) => probe.manifest === 'stored')).toHaveLength(6);
  });

  it('fails a host that reads a stored manifest by its own words and never by its level', () => {
    const detail = detailOf('search.indexText', { trustStoredManifest: true });
    for (const id of ['index.register.stored-sealed', 'index.model.answer.stored-sealed', 'index.model.indexing.stored-sealed']) {
      expect(detail).toContain(`${id}: allowed`);
    }
  });

  it('fails a host that seals mnpi in lower case only', () => {
    const detail = detailOf('search.indexText', { exactSealedLevel: true });
    expect(detail).toContain('index.register.stored-sealed-letter-case: allowed, expected KADK-620');
    expect(detail).toContain('index.model.answer.stored-sealed-letter-case: allowed, expected KADK-621');
    expect(detail).not.toContain('index.register.stored-sealed:');
  });
});

describe('text sent to a model is tied to a reader', () => {
  it('carries the reader and the access facts on every probe for an answer', () => {
    const probes = CONTRACT_PROBES.filter((probe) => probe.kind === 'sendToModel' && probe.purpose === 'answer');
    for (const probe of probes) expect(probe).toMatchObject({ caller: expect.any(String), recordAccess: expect.any(Boolean), alsoRequiresAccess: expect.any(Boolean) });
    expect(probes.filter((probe) => probe.expect === 'KADK-616')).toHaveLength(2);
    expect(probes.filter((probe) => probe.expect === 'KADK-618')).toHaveLength(2);
  });

  it('fails a host that sends a passage to a model without asking who reads the answer', () => {
    const detail = detailOf('search.indexText', { modelWithoutReader: true });
    for (const id of ['record-denied', 'also-requires-denied', 'no-caller', 'service']) {
      expect(detail).toContain(`index.model.answer.${id}: allowed`);
    }
    expect(detail).not.toContain('index.model.indexing');
  });

  it('lets a model read text for the index only when the type opted in', () => {
    expect(detailOf('search.indexText', { modelEverything: true })).toContain('index.model.indexing.opted-out: allowed, expected KADK-621');
  });
});

describe('refusals a host must give', () => {
  it('fails a host that shows a passage or applies a change for a service caller', () => {
    expect(detailOf('search.indexText', { answerWithoutCaller: true })).toContain('index.show.service: allowed, expected KADK-618');
    expect(detailOf('changes.operations', { answerWithoutCaller: true })).toContain('changes.apply.service: allowed, expected KADK-618');
  });

  it('fails a host that applies a confirmed change without reading the manifest lists again', () => {
    const detail = detailOf('changes.operations', { applyAnyKey: true });
    expect(detail).toBe('changes.apply.never-key: allowed, expected KADK-227; changes.apply.unlisted-key: allowed, expected KADK-226');
    expect(detailOf('changes.batch', { applyAnyKey: true })).toContain('batch.apply.never-key: allowed, expected KADK-227');
  });

  it('fails a host that indexes whatever read answers', () => {
    const detail = detailOf('search.indexText', { acceptAnyReadAnswer: true });
    for (const id of ['other-type', 'unasked-id', 'also-requires-unknown-type', 'also-requires-disabled-type', 'also-requires-sealed-type']) {
      expect(detail).toContain(`index.read.${id}: allowed, expected KADK-620`);
    }
  });

  it('fails a host that stores a preview of another operation, target or field', () => {
    const detail = detailOf('changes.operations', { storeAnyPreview: true });
    for (const id of ['other-operation', 'other-target', 'invalid-args', 'unlisted-field', 'other-refs']) {
      expect(detail).toContain(`changes.preview.answer.${id}: allowed, expected KADK-623`);
    }
  });

  it('refuses an owner type without a rule with its own code, not with the warning', () => {
    const codes = CONTRACT_PROBES.filter((probe) => probe.kind === 'openOwner' && probe.ownerRule === false).map((probe) => probe.expect);
    expect(new Set(codes)).toEqual(new Set(['KADK-625']));
    expect(CONTRACT_PROBES.some((probe) => probe.expect === 'KADK-229' || probe.expect === 'KADK-133')).toBe(false);
  });
});

describe('batch of confirmed changes', () => {
  it('passes a host that applies together what can be, and says so when it cannot', () => {
    expect(failing({})).toEqual([]);
    const answers = answerContractProbes(contractProbeRequest('changes.batch')).results;
    const modes = Object.fromEntries(answers.filter((row) => !row.refused).map((row) => [row.id, row.mode]));
    expect(modes).toEqual({
      'batch.apply.atomic': 'atomic',
      'batch.apply.local-ref': 'atomic',
      'batch.apply.no-batch-form': 'split',
      'batch.apply.two-addons': 'split',
      'batch.apply.two-targets': 'split',
    });
  });

  it('fails a host that applies one change at a time when the addon offers a batch', () => {
    expect(detailOf('changes.batch', { neverAtomic: true })).toBe(
      'batch.apply.atomic: mode split, expected atomic; batch.apply.local-ref: mode split, expected atomic'
    );
  });

  it('fails a host that says a batch is applied together when it is not', () => {
    const detail = detailOf('changes.batch', { alwaysAtomic: true });
    for (const id of ['no-batch-form', 'two-addons', 'two-targets']) expect(detail).toContain(`batch.apply.${id}: mode atomic, expected split`);
  });

  it('fails a host that takes any local reference', () => {
    const detail = detailOf('changes.batch', { anyLocalRef: true });
    for (const id of ['without-batch-form', 'across-addons', 'across-targets', 'to-later', 'unknown', 'not-create']) {
      expect(detail).toContain(`batch.apply.local-ref-${id}: allowed, expected KADK-624`);
    }
  });

  it('keeps every rule of the single form', () => {
    expect(detailOf('changes.batch', { answerWithoutCaller: true })).toContain('batch.apply.service: allowed, expected KADK-618');
    expect(detailOf('changes.batch', { ignoreNever: true })).toBe('batch.apply.never-key: allowed, expected KADK-227');
    expect(detailOf('changes.batch', { batchWithoutPreviews: true })).toBe('batch.apply.missing-preview: allowed, expected KADK-619');
    expect(detailOf('changes.batch', { mixedVersions: true })).toBe('batch.apply.two-versions: allowed, expected KADK-624');
    const unconfirmed = detailOf('changes.batch', { applyUnconfirmed: true });
    for (const state of ['unconfirmed', 'expired', 'changed', 'used', 'other-user']) expect(unconfirmed).toContain(`batch.apply.${state}: allowed`);
  });

  it('fails a host that lists the batch without change operations', () => {
    const row = contractCases(snapshotFor(['changes.batch'])).find((item) => item.id === 'contracts.changes.batch');
    expect(row?.detail).toBe('changes.batch needs changes.operations in hostFeatures');
  });

  it('does not send the expected mode to the host', () => {
    for (const probe of contractProbeRequest('changes.batch').probes) expect(probe).not.toHaveProperty('expectMode');
  });
});

describe('a host feature id this kit version does not know', () => {
  it('is named in the detail of contracts.features, and is not tested', () => {
    const cases = contractCases(snapshotFor(['search.indexText'], {}, ['search.indexText', 'search.indexTxt', 'future.feature']));
    const row = cases.find((item) => item.id === 'contracts.features');
    expect(row?.status).toBe('ok');
    expect(row?.detail).toBe('hostFeatures: search.indexText; not known to this kit version and not tested: search.indexTxt, future.feature');
  });

  it('says nothing more when every id is known', () => {
    const row = contractCases(snapshotFor(['search.indexText'])).find((item) => item.id === 'contracts.features');
    expect(row?.detail).toBe('hostFeatures: search.indexText');
  });
});

describe('copies of record text an addon declares', () => {
  it('sends the database block of a manifest with one copy in each probe', () => {
    const { probes } = contractProbeRequest('records.copies');
    expect(probes.map((probe) => probe.id)).toEqual([
      'copies.declare.complete',
      'copies.declare.with-gap',
      'copies.declare.core-table',
      'copies.declare.table-not-owned',
      'copies.declare.no-code-and-no-gap',
    ]);
    for (const probe of probes) expect(probe.database.recordCopies).toHaveLength(1);
  });

  it('passes a host that reads the field as the kit does', () => {
    expect(failing({})).toEqual([]);
  });

  it('fails a host that takes a copy in a table the addon does not own', () => {
    const detail = detailOf('records.copies', { anyCopyStore: true });
    expect(detail).toContain('copies.declare.core-table: allowed, expected KADK-323');
    expect(detail).toContain('copies.declare.table-not-owned: allowed, expected KADK-323');
    expect(failing({ anyCopyStore: true })).toEqual(['contracts.records.copies']);
  });

  it('fails a host that takes a rule with no code and no gap', () => {
    expect(detailOf('records.copies', { incompleteCopies: true })).toContain('copies.declare.no-code-and-no-gap: allowed, expected KADK-324');
  });

  it('does not test a host that does not list the feature', () => {
    const cases = contractCases(snapshotFor(['search.indexText']));
    expect(cases.some((row) => row.id === 'contracts.records.copies' && row.status === 'fail')).toBe(false);
  });
});
