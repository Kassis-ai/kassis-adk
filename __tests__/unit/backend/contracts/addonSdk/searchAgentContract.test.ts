import {
  AddonContractError,
  HOST_FEATURE_IDS,
  HOST_FEATURE_METHODS,
  MANIFEST_EXTEND_POINT_IDS,
  MANIFEST_SEARCH_INDEX_MODES,
  ADDON_MANIFEST_V2_SCHEMA,
  assertAddonCaller,
  assertUserCaller,
  callerOnlyCapability,
  defineChangeOperation,
  hostFeaturesOf,
  unknownHostFeaturesOf,
  manifestChangePolicy,
  manifestRecordTextPolicy,
  validateManifestV2,
  viewerScopedAnalytics,
  type AddonCaller,
  type ChangeOperationContribution,
} from '@kassis/addon-sdk';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

import { validManifest } from './fixtures/manifestV2.fixture.js';

const require = createRequire(import.meta.url);
const tierMatrix = require('@kassis/addon-sdk/tier-matrix.json') as {
  methods: { method: string; tier1: boolean; tier2: boolean }[];
};

type MutableManifest = Record<string, unknown>;

const ID = 'sample-tprm-check';

function manifestWith(changes: MutableManifest): MutableManifest {
  return { ...structuredClone(validManifest), ...changes };
}

function resourceType(extra: MutableManifest): MutableManifest {
  return {
    type: 'tprm:assessment',
    label: 'TPRM assessment',
    abilities: { preview: true },
    sensitivity: 'standard',
    ...extra,
  };
}

function issuesOf(manifest: unknown): string[] {
  return validateManifestV2(manifest).issues.map((issue) => `${issue.code} ${issue.path}`);
}

function caller(principal: Record<string, unknown> = { kind: 'user', userId: 7, email: null }): AddonCaller {
  return {
    principal,
    permissions: [],
    departmentIds: [],
    jurisdictionCodes: [],
    clearance: null,
  } as unknown as AddonCaller;
}

function thrownBy(run: () => unknown): AddonContractError {
  try {
    run();
  } catch (error) {
    if (error instanceof AddonContractError) return error;
    throw error;
  }
  throw new Error('expected a refusal');
}

describe('manifest: search index and AI text', () => {
  it('accepts copy, inPlace and none, and a manifest that says nothing', () => {
    for (const searchIndex of MANIFEST_SEARCH_INDEX_MODES) {
      expect(issuesOf(manifestWith({ resourceTypes: [resourceType({ searchIndex })] }))).toEqual([]);
    }
    expect(issuesOf(manifestWith({ resourceTypes: [resourceType({ aiText: true })] }))).toEqual([]);
    expect(validateManifestV2(validManifest).ok).toBe(true);
  });

  it('rejects an unknown mode (KADK-101)', () => {
    expect(issuesOf(manifestWith({ resourceTypes: [resourceType({ searchIndex: 'all' })] }))).toEqual([
      'KADK-101 resourceTypes[0].searchIndex',
    ]);
  });

  it('rejects a sealed type that copies its text or sends it to a model (KADK-132)', () => {
    const sealed = resourceType({ sensitivity: 'mnpi', searchIndex: 'copy', aiText: true });
    const { issues } = validateManifestV2(manifestWith({ resourceTypes: [sealed] }));
    expect(issues.map((issue) => `${issue.code} ${issue.path}`)).toEqual([
      'KADK-132 resourceTypes[0].searchIndex',
      'KADK-132 resourceTypes[0].aiText',
    ]);
    expect(issues[0]?.message).toBe(
      "resourceTypes[0].searchIndex is not allowed on a record type whose sensitivity is 'mnpi'"
    );
  });

  it('lets a sealed type be searched in place or not at all', () => {
    for (const searchIndex of ['inPlace', 'none']) {
      const sealed = resourceType({ sensitivity: 'mnpi', searchIndex, aiText: false });
      expect(issuesOf(manifestWith({ resourceTypes: [sealed] }))).toEqual([]);
    }
  });

  it('resolves closed defaults: nothing declared means no copy and no AI text', () => {
    const manifest = {
      resourceTypes: [
        { type: 'a:plain', sensitivity: 'standard' },
        { type: 'a:copy', sensitivity: 'confidential', searchIndex: 'copy', aiText: true },
        { type: 'a:place', sensitivity: 'standard', searchIndex: 'inPlace' },
        { type: 'a:sealed', sensitivity: 'mnpi', searchIndex: 'copy', aiText: true },
        { type: 'a:odd', sensitivity: 'standard', searchIndex: 'everything', aiText: 'yes' },
        { label: 'no type' },
      ],
    };
    expect(manifestRecordTextPolicy(manifest)).toEqual([
      { type: 'a:plain', searchIndex: 'none', aiText: false },
      { type: 'a:copy', searchIndex: 'copy', aiText: true },
      { type: 'a:place', searchIndex: 'inPlace', aiText: false },
      { type: 'a:sealed', searchIndex: 'none', aiText: false },
      { type: 'a:odd', searchIndex: 'none', aiText: false },
    ]);
    expect(manifestRecordTextPolicy(null)).toEqual([]);
    expect(manifestRecordTextPolicy({ resourceTypes: 'all' })).toEqual([]);
  });

  it('seals a stored level it cannot read: other letter case, spaces, an unknown word, none at all', () => {
    for (const sensitivity of ['MNPI', 'Mnpi', ' mnpi', 'mnpi ', 'secret', '', null, undefined, 3, ['standard']]) {
      const manifest = { resourceTypes: [{ type: 'a:stored', sensitivity, searchIndex: 'copy', aiText: true }] };
      expect(manifestRecordTextPolicy(manifest), String(sensitivity)).toEqual([
        { type: 'a:stored', searchIndex: 'none', aiText: false },
      ]);
    }
    const inPlace = { resourceTypes: [{ type: 'a:stored', sensitivity: 'MNPI', searchIndex: 'inPlace', aiText: true }] };
    expect(manifestRecordTextPolicy(inPlace)).toEqual([{ type: 'a:stored', searchIndex: 'inPlace', aiText: false }]);
  });

  it('gives a type listed twice one row with the most closed reading', () => {
    const open = { type: 'a:twice', sensitivity: 'standard', searchIndex: 'copy', aiText: true };
    const rows = (second: Record<string, unknown>): unknown =>
      manifestRecordTextPolicy({ resourceTypes: [open, { type: 'a:twice', ...second }] });
    expect(rows({ sensitivity: 'mnpi' })).toEqual([{ type: 'a:twice', searchIndex: 'none', aiText: false }]);
    expect(rows({ sensitivity: 'standard', searchIndex: 'inPlace', aiText: true })).toEqual([
      { type: 'a:twice', searchIndex: 'inPlace', aiText: true },
    ]);
    expect(rows({ sensitivity: 'standard', searchIndex: 'copy' })).toEqual([
      { type: 'a:twice', searchIndex: 'copy', aiText: false },
    ]);
    expect(manifestRecordTextPolicy({ resourceTypes: [{ type: 'a:twice', sensitivity: 'mnpi' }, open] })).toEqual([
      { type: 'a:twice', searchIndex: 'none', aiText: false },
    ]);
  });

  it('asks a type that lets text out to state a level the kit knows (KADK-132)', () => {
    const sealedIssues = (manifest: unknown): string[] =>
      issuesOf(manifest).filter((issue) => issue.startsWith('KADK-132'));
    const { sensitivity: _level, ...unstated } = resourceType({ searchIndex: 'copy', aiText: true });
    expect(sealedIssues(manifestWith({ resourceTypes: [unstated] }))).toEqual([
      'KADK-132 resourceTypes[0].searchIndex',
      'KADK-132 resourceTypes[0].aiText',
    ]);
    const { sensitivity: _other, ...quiet } = resourceType({ searchIndex: 'inPlace' });
    expect(sealedIssues(manifestWith({ resourceTypes: [quiet] }))).toEqual([]);
    expect(sealedIssues(manifestWith({ resourceTypes: [resourceType({ searchIndex: 'copy', aiText: true })] }))).toEqual([]);
  });
});

describe('manifest: change operations', () => {
  it('accepts operations and never-proposed operations in the addon namespace', () => {
    const changes = { operations: [`${ID}.assessment.edit`], never: ['sample_tprm_check.assessment.delete'] };
    expect(issuesOf(manifestWith({ changes }))).toEqual([]);
    expect(manifestChangePolicy(manifestWith({ changes }))).toEqual(changes);
  });

  it('rejects an operation outside the namespace (KADK-130)', () => {
    const changes = { operations: ['core.case.close'], never: ['other-addon.thing.delete'] };
    expect(issuesOf(manifestWith({ changes }))).toEqual([
      'KADK-130 changes.operations[0]',
      'KADK-130 changes.never[0]',
    ]);
  });

  it('rejects an operation that is both offered and never proposed (KADK-131)', () => {
    const key = `${ID}.assessment.delete`;
    expect(issuesOf(manifestWith({ changes: { operations: [key], never: [key] } }))).toEqual([
      'KADK-131 changes.never[0]',
    ]);
  });

  it('rejects a repeated key (KADK-116) and an unknown field (KADK-103)', () => {
    const key = `${ID}.assessment.edit`;
    expect(issuesOf(manifestWith({ changes: { operations: [key, key] } }))).toEqual([
      'KADK-116 changes.operations',
    ]);
    const codes = validateManifestV2(manifestWith({ changes: { always: [key] } })).issues.map((issue) => issue.code);
    expect(codes).toEqual(['KADK-103']);
  });

  it('resolves a closed policy: a key in both lists is never proposed, nothing declared offers nothing', () => {
    expect(manifestChangePolicy({ changes: { operations: ['a.b', 'a.c', 'a.b'], never: ['a.c'] } })).toEqual({
      operations: ['a.b'],
      never: ['a.c'],
    });
    expect(manifestChangePolicy({})).toEqual({ operations: [], never: [] });
    expect(manifestChangePolicy({ changes: { operations: 'a.b' } })).toEqual({ operations: [], never: [] });
  });
});

describe('manifest: extension point ids and tier matrix', () => {
  it('declares the three new points, in the schema too', () => {
    for (const id of ['changeOperation', 'indexText', 'outcomeCounts'] as const) {
      expect(MANIFEST_EXTEND_POINT_IDS).toContain(id);
    }
    expect([...MANIFEST_EXTEND_POINT_IDS]).toEqual([...MANIFEST_EXTEND_POINT_IDS].sort());
    const defs = ADDON_MANIFEST_V2_SCHEMA['$defs'] as Record<string, { enum: string[] }>;
    expect(defs['searchIndexMode']?.enum).toEqual([...MANIFEST_SEARCH_INDEX_MODES]);
  });

  it('lists every host feature method in the tier matrix, tier 1 only', () => {
    const rows = new Map(tierMatrix.methods.map((row) => [row.method, row]));
    for (const feature of HOST_FEATURE_IDS) {
      for (const method of HOST_FEATURE_METHODS[feature]) {
        expect(rows.get(method), method).toMatchObject({ tier1: true, tier2: false });
      }
    }
  });
});

describe('caller guards', () => {
  it('refuse a missing or malformed caller with KADK-618', () => {
    for (const value of [undefined, null, 'user', {}, { principal: { kind: 'admin', userId: 1 } }, caller({ kind: 'user' })]) {
      const error = thrownBy(() => assertAddonCaller(value, 'acme:alert outcome counts'));
      expect(error.code).toBe('KADK-618');
      expect(error.message).toBe('KADK-618 acme:alert outcome counts needs a caller issued by the host');
    }
    const missingScope = { principal: { kind: 'user', userId: 7, email: null }, permissions: [] };
    expect(() => assertAddonCaller(missingScope, 'count')).toThrow(/KADK-618/);
  });

  it('accept a host caller, and a user caller only when a person asked', () => {
    const user = caller();
    const service = caller({ kind: 'service', userId: null, email: null });
    expect(assertAddonCaller(service, 'read')).toBe(service);
    expect(assertUserCaller(user, 'count')).toBe(user);
    expect(thrownBy(() => assertUserCaller(service, 'count')).message).toBe('KADK-618 count needs a signed-in user');
    expect(() => assertUserCaller(caller({ kind: 'user', userId: null, email: null }), 'count')).toThrow(/KADK-618/);
  });

  it('do not put the caller in the error', () => {
    const error = thrownBy(() => assertUserCaller(caller({ kind: 'service', userId: null, email: 'svc@example.com' }), 'count'));
    expect(JSON.stringify(error.issue)).not.toContain('svc@example.com');
  });
});

describe('defineChangeOperation', () => {
  const operation: ChangeOperationContribution = {
    key: 'acme.note.edit',
    resourceType: 'acme:note',
    kind: 'update',
    labelKey: 'acme.changes.note.edit',
    input: { type: 'object' },
    preview: async () => ({ status: 'refused', reason: 'forbidden' }),
    apply: async () => ({ status: 'skipped', reason: 'no_change' }),
  };

  it('returns the operation unchanged', () => {
    expect(defineChangeOperation(operation)).toBe(operation);
  });

  it('refuses an operation without a preview or an apply step (KADK-228)', () => {
    const { preview: _preview, ...noPreview } = operation;
    const { apply: _apply, ...noApply } = operation;
    const first = thrownBy(() => defineChangeOperation(noPreview as ChangeOperationContribution));
    expect(first.code).toBe('KADK-228');
    expect(first.message).toBe("KADK-228 Change operation 'acme.note.edit' has no preview function");
    expect(thrownBy(() => defineChangeOperation(noApply as ChangeOperationContribution)).message).toContain(
      'has no apply function'
    );
  });
});

describe('viewerScopedAnalytics', () => {
  const contributor = viewerScopedAnalytics({
    contributorId: 'acme',
    datasets: [{ datasetId: 'acme.deals', grain: 'deal_id' }],
    pull: async (viewer, args) => [{ viewer: viewer.principal.userId, dataset: args.datasetId, hasViewer: 'viewer' in args }],
  });

  it('marks the contributor and hands the viewer to pull as its own argument', async () => {
    expect(contributor.viewerScoped).toBe(true);
    await expect(contributor.pull({ datasetId: 'acme.deals', viewer: caller() })).resolves.toEqual([
      { viewer: 7, dataset: 'acme.deals', hasViewer: false },
    ]);
  });

  it('rejects a pull without a signed-in viewer: no viewer never means every row', async () => {
    await expect(contributor.pull({ datasetId: 'acme.deals' })).rejects.toThrow(
      'KADK-618 analytics pull of acme.deals needs a caller issued by the host'
    );
    const service = caller({ kind: 'service', userId: null, email: null });
    await expect(contributor.pull({ datasetId: 'acme.deals', viewer: service })).rejects.toThrow(/a signed-in user/);
  });
});

describe('callerOnlyCapability', () => {
  const provision = callerOnlyCapability({
    capabilityId: 'acme.ownership',
    version: '1.0.0',
    forCaller: (asker, consumer) => ({
      owners: (entityId: string) => [entityId, consumer.addonId, asker.principal.userId],
    }),
  });

  it('refuses every method of the plain implementation (KADK-618)', () => {
    expect(provision.callerRequired).toBe(true);
    const error = thrownBy(() => provision.implementation.owners('e1'));
    expect(error.code).toBe('KADK-618');
    expect(error.message).toContain('acme.ownership.owners needs a caller');
    expect((provision.implementation as unknown as { then?: unknown }).then).toBeUndefined();
  });

  it('answers through forCaller, with the consumer named by the host', () => {
    const bound = provision.forCaller?.(caller(), { addonId: 'party-management' });
    expect(bound?.owners('e1')).toEqual(['e1', 'party-management', 7]);
  });

  it('refuses forCaller without a caller or without the consumer, before the provider runs (KADK-618)', () => {
    let ran = 0;
    const counted = callerOnlyCapability({
      capabilityId: 'acme.ownership',
      version: '1.0.0',
      forCaller: () => ((ran += 1), { owners: () => ['everything'] }),
    });
    const forCaller = counted.forCaller as unknown as (caller?: unknown, consumer?: unknown) => unknown;
    const consumer = { addonId: 'party-management' };
    for (const missing of [undefined, null, {}, { principal: { kind: 'user' } }]) {
      expect(thrownBy(() => forCaller(missing, consumer)).code).toBe('KADK-618');
    }
    for (const unnamed of [undefined, null, {}, { addonId: '' }]) {
      expect(thrownBy(() => forCaller(caller(), unnamed)).code).toBe('KADK-618');
    }
    expect(ran).toBe(0);
    forCaller(caller(), consumer);
    expect(ran).toBe(1);
  });
});

describe('hostFeaturesOf', () => {
  it('reads only known feature ids, and nothing from a catalog without the field', () => {
    expect(hostFeaturesOf({ hostFeatures: ['search.indexText', 'made.up', 'analytics.viewer'] })).toEqual([
      'analytics.viewer',
      'search.indexText',
    ]);
    for (const catalog of [null, undefined, {}, { hostFeatures: 'search.indexText' }, 'catalog']) {
      expect(hostFeaturesOf(catalog)).toEqual([]);
      expect(unknownHostFeaturesOf(catalog)).toEqual([]);
    }
  });

  it('names what a catalog lists that this kit version does not know', () => {
    const catalog = { hostFeatures: ['search.indexText', 'made.up', 'Search.IndexText', 7] };
    expect(unknownHostFeaturesOf(catalog)).toEqual(['made.up', 'Search.IndexText', '7']);
    expect(unknownHostFeaturesOf({ hostFeatures: [...HOST_FEATURE_IDS] })).toEqual([]);
    expect(HOST_FEATURE_METHODS['changes.batch']).toEqual([]);
  });
});
