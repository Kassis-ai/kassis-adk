import {
  HOST_FEATURE_IDS,
  manifestRecordCopies,
  recordCopyGaps,
  validateManifestV2,
  type AddonManifestV2,
  type ManifestRecordCopy,
} from '@kassis/addon-sdk';
import { describe, expect, it } from 'vitest';

import { validManifest } from './fixtures/manifestV2.fixture.js';

type Loose = Record<string, unknown>;

const SCHEMA = 'addon_sample_tprm_check';
const rule = { today: 'Readers of the assessment only.', enforcedBy: ['src/routes/assessments.ts'] };
const gap = { found: '2026-12-21', closedBy: 'version 1.4', missing: 'No retention period.' };
const copy: ManifestRecordCopy = {
  store: 'tprm_snapshots',
  holds: 'The answers of an assessment at the time it was closed.',
  sources: ['sample-tprm-check:assessment', 'entity'],
  access: rule,
  erasure: { today: 'Deleted with the assessment.', enforcedBy: ['src/services/erase.ts'] },
  retention: { today: 'Nothing.', enforcedBy: [], gap },
};

function manifestWith(recordCopies: unknown, database: Loose = {}): Loose {
  return {
    ...structuredClone(validManifest),
    tier: 1,
    data: { schema: SCHEMA, retention: 'retain' },
    database: {
      ownedTables: ['tprm_assessments', 'tprm_snapshots'],
      readAccess: ['cases'],
      ...database,
      ...(recordCopies === undefined ? {} : { recordCopies }),
    },
  };
}

function issuesOf(manifest: unknown): string[] {
  return validateManifestV2(manifest).issues.map((issue) => `${issue.code} ${issue.path}`);
}

describe('database.recordCopies', () => {
  it('is optional: a manifest without it validates as before and declares no copy', () => {
    expect(issuesOf(manifestWith(undefined))).toEqual([]);
    expect(manifestRecordCopies(manifestWith(undefined))).toEqual([]);
    expect(manifestRecordCopies(null)).toEqual([]);
    expect(manifestRecordCopies({ database: { recordCopies: 'all' } })).toEqual([]);
  });

  it('accepts a copy in an owned table with three complete rules, one of them a gap', () => {
    const manifest = manifestWith([copy]);
    expect(issuesOf(manifest)).toEqual([]);
    expect(manifestRecordCopies(manifest)).toEqual([copy]);
    expect(recordCopyGaps(copy)).toEqual(['retention']);
    const typed: AddonManifestV2['database'] = { ownedTables: ['tprm_snapshots'], recordCopies: [copy] };
    expect(typed?.recordCopies).toHaveLength(1);
  });

  it('refuses a copy in a core table or in a table nobody declared (KADK-323)', () => {
    const core = manifestWith([{ ...copy, store: 'cases' }]);
    const unknown = manifestWith([{ ...copy, store: 'entities' }]);
    expect(issuesOf(core)).toEqual(['KADK-323 database.recordCopies[0].store']);
    expect(issuesOf(unknown)).toEqual(['KADK-323 database.recordCopies[0].store']);
    expect(manifestRecordCopies(core)).toEqual([]);
    expect(manifestRecordCopies(unknown)).toEqual([]);
  });

  it('refuses a copy when the addon owns no table at all', () => {
    const manifest = { ...structuredClone(validManifest), database: { recordCopies: [copy] } };
    expect(issuesOf(manifest)).toContain('KADK-323 database.recordCopies[0].store');
    expect(manifestRecordCopies(manifest)).toEqual([]);
  });

  it('reads a store with or without the data.schema prefix as the same owned table', () => {
    const owned = { ownedTables: [`${SCHEMA}.snapshots`] };
    const tierTwo = (recordCopies: unknown): Loose => ({
      ...structuredClone(validManifest),
      data: { schema: SCHEMA, retention: 'retain' },
      database: { ...owned, recordCopies },
    });
    expect(issuesOf(tierTwo([{ ...copy, store: 'snapshots' }]))).toEqual([]);
    expect(issuesOf(tierTwo([{ ...copy, store: `${SCHEMA}.snapshots` }]))).toEqual([]);
    const twice = tierTwo([{ ...copy, store: 'snapshots' }, { ...copy, store: `${SCHEMA}.snapshots` }]);
    expect(issuesOf(twice)).toEqual(['KADK-116 database.recordCopies']);
    expect(manifestRecordCopies(twice)).toHaveLength(1);
  });

  it('refuses a rule that names no code and no gap (KADK-324)', () => {
    const bare = { today: 'Nothing.', enforcedBy: [] };
    const manifest = manifestWith([{ ...copy, access: bare, retention: bare }]);
    expect(issuesOf(manifest)).toEqual([
      'KADK-324 database.recordCopies[0].access',
      'KADK-324 database.recordCopies[0].retention',
    ]);
    expect(manifestRecordCopies(manifest)).toEqual([]);
  });

  it.each([
    ['a missing rule', { ...copy, erasure: undefined }],
    ['no source', { ...copy, sources: [] }],
    ['a blank holds', { ...copy, holds: '  ' }],
    ['a blank today', { ...copy, access: { ...rule, today: '' } }],
    ['a gap without a day', { ...copy, retention: { today: 'Nothing.', enforcedBy: [], gap: { ...gap, found: 'soon' } } }],
    ['a gap without what closes it', { ...copy, retention: { today: 'Nothing.', enforcedBy: [], gap: { ...gap, closedBy: undefined } } }],
    ['a path outside the package', { ...copy, access: { ...rule, enforcedBy: ['../../server/secret.ts'] } }],
    ['an absolute path', { ...copy, access: { ...rule, enforcedBy: ['/etc/passwd'] } }],
    ['a field the host owns', { ...copy, owner: 'core' }],
  ])('refuses an entry with %s', (_label, entry) => {
    const manifest = manifestWith([JSON.parse(JSON.stringify(entry))]);
    const { ok, issues } = validateManifestV2(manifest);
    expect(ok).toBe(false);
    expect(issues.every((issue) => issue.path.startsWith('database.recordCopies'))).toBe(true);
  });

  it('leaves an incomplete entry out of what the host registers', () => {
    const half = { store: 'tprm_assessments', holds: 'Answers.', sources: ['entity'], access: rule };
    expect(manifestRecordCopies(manifestWith([half, copy]))).toEqual([copy]);
  });

  it('is gated by its own host feature id', () => {
    expect(HOST_FEATURE_IDS).toContain('records.copies');
  });
});
