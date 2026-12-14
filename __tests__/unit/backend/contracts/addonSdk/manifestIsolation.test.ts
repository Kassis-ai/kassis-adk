import {
  manifestHostServices,
  manifestTableAccess,
  validateManifestV2,
  type AddonManifestV2,
} from '@kassis/addon-sdk';
import { describe, expect, it } from 'vitest';

import { validManifest } from './fixtures/manifestV2.fixture.js';

type MutableManifest = Record<string, unknown>;

const grant = {
  table: 'entities',
  justification: 'Risk rating is written before the party facade exposes it.',
  removalDeadline: '2027-06-30',
};

function tierOne(changes: MutableManifest = {}): MutableManifest {
  return {
    ...structuredClone(validManifest),
    tier: 1,
    data: { schema: 'addon_sample_tprm_check', retention: 'retain' },
    database: { ownedTables: ['tprm_assessments'] },
    ...changes,
  };
}

function issuesOf(manifest: unknown): Array<{ code: string; path: string }> {
  return validateManifestV2(manifest).issues.map(({ code, path }) => ({ code, path }));
}

// Compiles only while the types accept the new fields.
const typed = {
  ...validManifest,
  tier: 1,
  hostServices: ['caseService', 'entity.matching'],
  database: { ownedTables: ['tprm_assessments'], readAccess: ['cases'], writeAccess: [grant] },
} as const satisfies AddonManifestV2;

describe('manifest isolation fields', () => {
  it('accepts a tier 1 write grant and declared host services', () => {
    expect(validateManifestV2(typed)).toEqual({ ok: true, issues: [] });
  });

  it('requires a justification of at least 15 characters on a write grant', () => {
    const database = { writeAccess: [{ table: 'entities', justification: 'because' }] };
    expect(issuesOf(tierOne({ database }))).toEqual([
      { code: 'KADK-101', path: 'database.writeAccess[0].justification' },
    ]);
    const missing = { writeAccess: [{ table: 'entities' }] };
    expect(issuesOf(tierOne({ database: missing }))[0]?.code).toBe('KADK-102');
  });

  it('rejects a host service name that is not a DI key', () => {
    expect(issuesOf(tierOne({ hostServices: ['case service'] }))).toEqual([
      { code: 'KADK-101', path: 'hostServices[0]' },
    ]);
  });

  it('reports a table declared at two access levels', () => {
    const database = {
      ownedTables: ['tprm_assessments'],
      readAccess: ['entities', 'tprm_assessments'],
      writeAccess: [grant],
    };
    expect(issuesOf(tierOne({ database }))).toEqual([
      { code: 'KADK-322', path: 'database.readAccess[1]' },
      { code: 'KADK-322', path: 'database.readAccess[0]' },
    ]);
  });

  it('reports duplicate write grants and host services', () => {
    const database = { ownedTables: ['tprm_assessments'], writeAccess: [grant, grant] };
    const codes = issuesOf(tierOne({ database, hostServices: ['caseService', 'caseService'] }));
    expect(codes).toEqual([
      { code: 'KADK-116', path: 'database.writeAccess' },
      { code: 'KADK-116', path: 'hostServices' },
    ]);
  });

  it('refuses writeAccess and hostServices on a tier 2 addon', () => {
    const database = {
      ownedTables: ['addon_sample_tprm_check.assessments'],
      writeAccess: [grant],
    };
    expect(issuesOf({ ...validManifest, database, hostServices: [] })).toEqual([
      { code: 'KADK-321', path: 'database.writeAccess' },
      { code: 'KADK-225', path: 'hostServices' },
    ]);
  });
});

describe('manifestTableAccess', () => {
  it('splits tables into owned, write and read-only levels', () => {
    const access = manifestTableAccess({
      database: {
        ownedTables: ['inv_cases'],
        readAccess: ['cases', 'users', 'entities'],
        writeAccess: [grant],
      },
      legacyTables: [{ tableName: 'inv_cases', newName: 'investigation_panel_cases' }],
    });
    expect(access).toEqual({
      owned: ['inv_cases', 'investigation_panel_cases'],
      write: ['entities'],
      read: ['cases', 'users'],
    });
  });

  it('returns empty levels for a manifest without database', () => {
    expect(manifestTableAccess(null)).toEqual({ owned: [], write: [], read: [] });
  });
});

describe('manifestHostServices', () => {
  it('returns null when hostServices is absent and the unique names when present', () => {
    expect(manifestHostServices({ id: 'x' })).toBeNull();
    expect(manifestHostServices({ hostServices: [] })).toEqual([]);
    expect(manifestHostServices({ hostServices: ['caseService', 'caseService', 'eventBus'] })).toEqual(
      ['caseService', 'eventBus']
    );
  });
});
