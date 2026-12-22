import {
  assertUserCaller,
  callerOnlyCapability,
  defineChangeOperation,
  viewerScopedAnalytics,
} from '@kassis/addon-sdk';

import {
  changePreviewIssues,
  exerciseChangeOperation,
  exerciseOutcomeCounts,
  exerciseViewerAnalytics,
  indexRecordTextIssues,
  indexTextIssues,
  testCaller,
  testServiceCaller,
} from './exercise.mjs';

const VIEW = 'acme.alerts.view';
const ALERTS = [
  { id: 'a1', outcome: 'closed', reason: 'false_positive' },
  { id: 'a2', outcome: 'closed', reason: 'false_positive' },
  { id: 'a3', outcome: 'escalated', reason: null },
];

/** Counts as the caller: a caller without the view permission can open nothing. */
function outcomeCounts(extra = {}) {
  return {
    resourceType: 'acme:alert',
    outcomes: [
      { code: 'closed', labelKey: 'acme.outcome.closed' },
      { code: 'escalated', labelKey: 'acme.outcome.escalated' },
    ],
    reasons: [{ code: 'false_positive', labelKey: 'acme.reason.false_positive' }],
    count: async (caller, query) => {
      const checked = assertUserCaller(caller, 'acme:alert outcome counts');
      const visible = checked.permissions.includes(VIEW) ? ALERTS : [];
      const byKey = new Map();
      for (const row of visible) {
        const key = `${row.outcome}|${row.reason ?? ''}`;
        byKey.set(key, { outcome: row.outcome, reason: row.reason, count: (byKey.get(key)?.count ?? 0) + 1 });
      }
      const groups = [...byKey.values()];
      return { total: visible.length, groups: groups.slice(0, query.limit), truncated: groups.length > query.limit };
    },
    ...extra,
  };
}

function editNote(extra = {}) {
  return {
    key: 'acme.note.edit',
    resourceType: 'acme:note',
    kind: 'update',
    labelKey: 'acme.changes.note.edit',
    input: { type: 'object', additionalProperties: false, properties: { title: { type: 'string' } } },
    fields: ['title'],
    preview: async (caller, request) => {
      assertUserCaller(caller, 'acme.note.edit preview');
      return {
        status: 'ready',
        change: request,
        summary: { key: 'acme.changes.note.edit.summary', params: { title: 'New title' } },
        changes: [{ field: 'title', labelKey: 'acme.fields.title', from: 'Old title', to: 'New title' }],
        consequences: [],
        approval: 'held',
        targetVersion: '4',
      };
    },
    apply: async (caller) => {
      assertUserCaller(caller, 'acme.note.edit apply');
      return { status: 'sent_for_approval', requestId: 'req-1' };
    },
    ...extra,
  };
}

describe('outcome counts contribution', () => {
  it('passes a handler that counts as the caller and refuses a missing or service caller', async () => {
    const insider = await exerciseOutcomeCounts(outcomeCounts(), { caller: testCaller({ permissions: [VIEW] }) });
    expect(insider.issues).toEqual([]);
    expect(insider.result).toEqual({
      total: 3,
      groups: [
        { outcome: 'closed', reason: 'false_positive', count: 2 },
        { outcome: 'escalated', reason: null, count: 1 },
      ],
      truncated: false,
    });
  });

  it('counts nothing for a caller who can open no record', async () => {
    const outsider = await exerciseOutcomeCounts(outcomeCounts());
    expect(outsider.ok).toBe(true);
    expect(outsider.result).toEqual({ total: 0, groups: [], truncated: false });
  });

  it('fails a handler that answers when no user asked', async () => {
    const open = outcomeCounts({ count: async () => ({ total: 3, groups: [], truncated: true }) });
    const result = await exerciseOutcomeCounts(open);
    expect(result.ok).toBe(false);
    expect(result.issues).toContain('count answered without a caller');
    expect(result.issues).toContain('count answered a service caller');
  });

  it('fails free text in place of a declared code, and a total that does not match', async () => {
    const wrong = outcomeCounts({
      count: async (caller) => {
        assertUserCaller(caller, 'count');
        return { total: 5, groups: [{ outcome: 'Closed by Ada Lovelace', reason: 'because', count: 2 }], truncated: false };
      },
    });
    const result = await exerciseOutcomeCounts(wrong);
    expect(result.issues).toEqual([
      'groups[0].outcome is not a declared outcome code',
      'groups[0].reason is not a declared reason code',
      'total does not match the groups',
    ]);
  });

  it('fails a registration without a handler or with a label that is a sentence', async () => {
    const result = await exerciseOutcomeCounts({
      resourceType: 'acme:alert',
      outcomes: [{ code: 'closed', labelKey: 'Closed alerts' }],
    });
    expect(result.issues).toEqual(['outcomes[0].labelKey must be an i18n key', 'count must be a function']);
  });
});

describe('index text contribution', () => {
  const record = {
    record: { resourceType: 'acme:note', id: 'n1' },
    status: 'open',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
    contentHash: 'sha256-1f',
    passages: [{ key: 'body', text: 'First passage', field: 'body' }],
    alsoRequires: [{ resourceType: 'acme:deal', id: 'd1' }],
  };

  it('accepts a record that names its parent, its dates, a hash and its passages', () => {
    expect(indexRecordTextIssues(record, 'acme:note')).toEqual([]);
    expect(indexTextIssues({ resourceType: 'acme:note', read: async () => [], listChanged: async () => ({ ids: [], nextCursor: null }) })).toEqual([]);
  });

  it('rejects a record of another type, without a hash, or with repeated passage keys', () => {
    const issues = indexRecordTextIssues(
      { ...record, contentHash: '', passages: [{ key: 'body', text: 'a' }, { key: 'body', text: 'b' }] },
      'acme:other'
    );
    expect(issues).toEqual([
      'record.resourceType must be acme:other',
      'contentHash is required',
      'each passage needs its own key',
    ]);
    expect(indexTextIssues({ resourceType: 'acme:note', read: async () => [] })).toEqual(['listChanged must be a function']);
  });

  it('rejects a record that read was not asked for', () => {
    expect(indexRecordTextIssues(record, 'acme:note', ['n1', 'n2'])).toEqual([]);
    expect(indexRecordTextIssues(record, 'acme:note', ['n2'])).toEqual(['record.id was not asked for']);
  });
});

describe('change operation contribution', () => {
  it('cannot be defined without a preview or an apply step', () => {
    const { preview: _preview, ...noPreview } = editNote();
    const { apply: _apply, ...noApply } = editNote();
    expect(() => defineChangeOperation(noPreview)).toThrow(/KADK-228.*no preview function/);
    expect(() => defineChangeOperation(noApply)).toThrow(/KADK-228.*no apply function/);
    expect(defineChangeOperation(editNote()).key).toBe('acme.note.edit');
  });

  it('passes an operation whose preview shows old and new values and whose steps need a user', async () => {
    const result = await exerciseChangeOperation(defineChangeOperation(editNote()), {
      target: { resourceType: 'acme:note', id: 'n1' },
      args: { title: 'New title' },
    });
    expect(result.issues).toEqual([]);
    expect(result.preview?.approval).toBe('held');
  });

  it('fails an operation whose preview or apply runs without a user', async () => {
    const open = editNote({
      preview: async (_caller, request) => ({
        status: 'ready',
        change: request,
        summary: { key: 'acme.changes.note.edit.summary' },
        changes: [],
        consequences: [],
        approval: 'none',
        targetVersion: null,
      }),
      apply: async () => ({ status: 'applied', record: null }),
    });
    const result = await exerciseChangeOperation(open);
    expect(result.issues).toEqual([
      'preview answered without a caller',
      'preview answered a service caller',
      'apply answered without a caller',
      'apply answered a service caller',
      'an update preview must show at least one old and new value',
    ]);
  });

  it('checks the shape of a preview', () => {
    expect(changePreviewIssues({ status: 'refused', reason: 'forbidden' })).toEqual([]);
    expect(changePreviewIssues({ status: 'refused', reason: 'busy' })).toEqual(['refused preview needs a known reason']);
    expect(
      changePreviewIssues({
        status: 'ready',
        change: { operation: 'acme.note.edit', target: null, args: {} },
        summary: { key: 'Edit the note' },
        changes: [{ field: 'title', labelKey: 'acme.fields.title', to: 'x' }],
        consequences: [],
        approval: 'done',
        targetVersion: null,
      })
    ).toEqual([
      'summary.key must be an i18n key',
      'each change needs field, labelKey, from and to',
      'approval must be none or held',
    ]);
  });
});

describe('viewer-scoped analytics contributor', () => {
  const deals = [
    { deal_id: 1, team: [7] },
    { deal_id: 2, team: [8] },
  ];
  const contributor = () =>
    viewerScopedAnalytics({
      contributorId: 'acme',
      datasets: [{ datasetId: 'acme.deal_book', grain: 'deal_id' }],
      pull: async (viewer) =>
        deals.filter((deal) => deal.team.includes(viewer.principal.userId ?? -1)).map(({ deal_id }) => ({ deal_id })),
    });

  it('returns only the rows the viewer may see and refuses a pull without a viewer', async () => {
    const result = await exerciseViewerAnalytics(contributor());
    expect(result.issues).toEqual([]);
    expect(result.rows).toEqual({ 'acme.deal_book': [{ deal_id: 1 }] });
    await expect(contributor().pull({ datasetId: 'acme.deal_book' })).rejects.toThrow(/KADK-618/);
    await expect(contributor().pull({ datasetId: 'acme.deal_book', viewer: testServiceCaller() })).rejects.toThrow(
      /a signed-in user/
    );
  });

  it('fails a contributor that returns every row to anyone', async () => {
    const result = await exerciseViewerAnalytics({
      contributorId: 'acme',
      datasets: [{ datasetId: 'acme.deal_book', grain: 'deal_id' }],
      pull: async () => deals,
    });
    expect(result.issues).toEqual([
      'viewerScoped must be true',
      'pull of acme.deal_book answered without a caller',
      'pull of acme.deal_book answered a service caller',
    ]);
  });
});

describe('caller-only capability', () => {
  it('answers only through forCaller', () => {
    const provision = callerOnlyCapability({
      capabilityId: 'acme.ownership',
      version: '1.0.0',
      forCaller: (caller, consumer) => ({
        owners: () => ({ asked: caller.principal.userId, through: consumer.addonId }),
      }),
    });
    expect(provision.callerRequired).toBe(true);
    expect(() => provision.implementation.owners()).toThrow(/KADK-618.*acme\.ownership\.owners/);
    expect(provision.forCaller?.(testCaller(), { addonId: 'party-management' }).owners()).toEqual({
      asked: 7,
      through: 'party-management',
    });
  });

  it('refuses forCaller without a caller: no caller is never everyone', () => {
    const provision = callerOnlyCapability({
      capabilityId: 'acme.ownership',
      version: '1.0.0',
      forCaller: (caller) => ({ owners: () => (caller ? ['mine'] : ['everything']) }),
    });
    expect(() => provision.forCaller(undefined, { addonId: 'party-management' })).toThrow(/KADK-618/);
    expect(() => provision.forCaller(testCaller(), undefined)).toThrow(/KADK-618.*consumer/);
  });
});
