import {
  AddonContractError,
  CHANGE_LOCAL_REF_KEY,
  batchContentToConfirm,
  changeBatchIssues,
  changeBatchOutcome,
  changeBatchResultIssues,
  changeLocalRefsIn,
  changePreviewMismatches,
  defineChangeBatch,
  defineChangeOperation,
  getKadkCode,
  hasMalformedChangeLocalRef,
  isChangeLocalRef,
  previewContentToConfirm,
  resolveChangeLocalRefs,
  type ChangeBatchResult,
  type ChangeOperationContribution,
  type ChangePreview,
  type ChangeRequest,
  type ConfirmedChangeBatch,
} from '@kassis/addon-sdk';
import { describe, expect, it } from 'vitest';

const GRAPH = { resourceType: 'acme:graph', id: 'g1' };
const ADD_NODE = 'acme.graph.node.add';
const ADD_LINK = 'acme.graph.link.add';
const RENAME = 'acme.graph.rename';
const KINDS = { [ADD_NODE]: 'create', [ADD_LINK]: 'create', [RENAME]: 'update' } as const;

function change(operation: string, args: ChangeRequest['args']): ChangeRequest {
  return { operation, target: GRAPH, args };
}

function batchOf(...changes: ConfirmedChangeBatch['changes']): ConfirmedChangeBatch {
  return { target: GRAPH, targetVersion: '4', confirmationId: 'conf-1', changes };
}

const nodeThenLink = batchOf(
  { ref: 'c1', change: change(ADD_NODE, { name: 'Acme Ltd' }) },
  { ref: 'c2', change: change(ADD_LINK, { from: 'n7', to: { $changeRef: 'c1' } }) }
);

function codeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof AddonContractError) return error.code;
    throw error;
  }
  return 'no refusal';
}

describe('local references', () => {
  it('are objects with the one key and a name', () => {
    expect(CHANGE_LOCAL_REF_KEY).toBe('$changeRef');
    expect(isChangeLocalRef({ $changeRef: 'c1' })).toBe(true);
    for (const value of [{ $changeRef: '' }, { $changeRef: 1 }, { $changeRef: 'c1', id: 'n1' }, 'c1', null, ['c1']]) {
      expect(isChangeLocalRef(value)).toBe(false);
    }
  });

  it('are found anywhere in args, once each', () => {
    const args = { to: { $changeRef: 'c1' }, also: [{ node: { $changeRef: 'c2' } }, { $changeRef: 'c1' }] };
    expect(changeLocalRefsIn(args)).toEqual(['c1', 'c2']);
    expect(changeLocalRefsIn({ name: 'c1' })).toEqual([]);
  });

  it('resolve to the ids the addon made, and to nothing else', () => {
    const args = { from: 'n7', to: { $changeRef: 'c1' }, tags: [{ $changeRef: 'c1' }, 'x'] };
    expect(resolveChangeLocalRefs(args, { c1: 'n42' })).toEqual({ from: 'n7', to: 'n42', tags: ['n42', 'x'] });
    expect(codeOf(() => resolveChangeLocalRefs(args, {}))).toBe('KADK-624');
    expect(codeOf(() => resolveChangeLocalRefs({ to: { $changeRef: 'toString' } }, {}))).toBe('KADK-624');
    expect(args.to).toEqual({ $changeRef: 'c1' });
  });
});

describe('a malformed local reference', () => {
  const extra = { [CHANGE_LOCAL_REF_KEY]: 'c9', x: 1 };

  it('is any object with the key that is not exactly one name', () => {
    expect(hasMalformedChangeLocalRef({ to: extra })).toBe(true);
    expect(hasMalformedChangeLocalRef({ to: [{ [CHANGE_LOCAL_REF_KEY]: '' }] })).toBe(true);
    expect(hasMalformedChangeLocalRef({ to: { [CHANGE_LOCAL_REF_KEY]: 'c1' }, name: 'x' })).toBe(false);
  });

  it('stops a batch and is never resolved', () => {
    const batch = batchOf({ ref: 'c1', change: change(ADD_LINK, { from: 'n7', to: extra }) });
    expect(changeBatchIssues(batch, KINDS)).toEqual(['malformed_ref']);
    expect(codeOf(() => resolveChangeLocalRefs({ to: extra }, { c9: 'n1' }))).toBe('KADK-624');
  });
});

describe('changeBatchIssues', () => {
  it('accepts changes to one target, and a reference to an earlier change that creates', () => {
    expect(changeBatchIssues(nodeThenLink, KINDS)).toEqual([]);
    expect(changeBatchIssues(nodeThenLink)).toEqual([]);
  });

  it('refuses an empty batch, a batch without a target and a repeated ref', () => {
    expect(changeBatchIssues(batchOf())).toEqual(['empty']);
    expect(changeBatchIssues(null)).toEqual(['empty']);
    expect(changeBatchIssues({ ...nodeThenLink, target: null })).toEqual(['no_target']);
    const twice = batchOf(nodeThenLink.changes[0]!, { ref: 'c1', change: change(RENAME, { name: 'x' }) });
    expect(changeBatchIssues(twice, KINDS)).toEqual(['duplicate_ref']);
  });

  it('refuses a change about another record', () => {
    const other = { operation: RENAME, target: { resourceType: 'acme:graph', id: 'g2' }, args: {} };
    expect(changeBatchIssues(batchOf(nodeThenLink.changes[0]!, { ref: 'c2', change: other }), KINDS)).toEqual(['mixed_target']);
    const none = { operation: ADD_NODE, target: null, args: {} };
    expect(changeBatchIssues(batchOf({ ref: 'c1', change: none }), KINDS)).toEqual(['mixed_target']);
  });

  it('refuses a reference to a later change, to itself, to no change, or to one that creates nothing', () => {
    const [node, link] = nodeThenLink.changes as [ConfirmedChangeBatch['changes'][number], ConfirmedChangeBatch['changes'][number]];
    expect(changeBatchIssues(batchOf(link, node), KINDS)).toEqual(['unknown_ref']);
    expect(changeBatchIssues(batchOf({ ref: 'c1', change: change(ADD_LINK, { to: { $changeRef: 'c1' } }) }), KINDS)).toEqual(['unknown_ref']);
    expect(changeBatchIssues(batchOf({ ref: 'c1', change: change(ADD_LINK, { to: { $changeRef: 'c9' } }) }), KINDS)).toEqual(['unknown_ref']);
    const onRename = batchOf(
      { ref: 'c1', change: change(RENAME, { name: 'x' }) },
      { ref: 'c2', change: change(ADD_LINK, { to: { $changeRef: 'c1' } }) }
    );
    expect(changeBatchIssues(onRename, KINDS)).toEqual(['ref_not_create']);
    expect(changeBatchIssues(onRename, {})).toEqual(['ref_not_create']);
  });
});

describe('what is confirmed for several changes', () => {
  const ready = (request: ChangeRequest): ChangePreview => ({
    status: 'ready',
    change: request,
    summary: { key: 'acme.changes.summary' },
    changes: [],
    consequences: [],
    approval: 'none',
    targetVersion: '4',
  });
  const ann = ready(change(ADD_NODE, { name: 'Ann' }));
  const bob = ready(change(ADD_NODE, { name: 'Bob' }));
  const link = ready(change(ADD_LINK, { from: 'n7', to: { $changeRef: 'c1' } }));
  const hashOf = (value: unknown): string => JSON.stringify(value);
  const asBatch = (rows: readonly { ref: string; preview: ChangePreview }[]): ConfirmedChangeBatch =>
    batchOf(...rows.flatMap(({ ref, preview }) => (preview.status === 'ready' ? [{ ref, change: preview.change }] : [])));

  const confirmed = [{ ref: 'c1', preview: ann }, { ref: 'c2', preview: bob }, { ref: 'c3', preview: link }];
  const renamed = [{ ref: 'c2', preview: ann }, { ref: 'c1', preview: bob }, { ref: 'c3', preview: link }];
  const reordered = [{ ref: 'c2', preview: bob }, { ref: 'c1', preview: ann }, { ref: 'c3', preview: link }];

  it('covers the local names: two swapped names send the link to another person', () => {
    const each = (rows: typeof confirmed): string[] => rows.map((row) => hashOf(previewContentToConfirm(row.preview))).sort();
    expect(each(renamed)).toEqual(each(confirmed));
    expect(changeBatchIssues(asBatch(renamed), KINDS)).toEqual([]);
    expect(hashOf(batchContentToConfirm(renamed))).not.toBe(hashOf(batchContentToConfirm(confirmed)));
  });

  it('covers the order of the changes', () => {
    expect(changeBatchIssues(asBatch(reordered), KINDS)).toEqual([]);
    expect(hashOf(batchContentToConfirm(reordered))).not.toBe(hashOf(batchContentToConfirm(confirmed)));
  });

  it('is the ordered list of local name and shown content, and null with a refused preview', () => {
    const content = batchContentToConfirm(confirmed);
    expect(content?.map((row) => row.ref)).toEqual(['c1', 'c2', 'c3']);
    expect(content?.[2]?.content).toEqual(previewContentToConfirm(link));
    expect(batchContentToConfirm([...confirmed, { ref: 'c4', preview: { status: 'refused', reason: 'forbidden' } }])).toBeNull();
  });
});

describe('changeBatchResultIssues', () => {
  const applied = { status: 'applied', record: null } as const;
  const result = (committed: boolean, ...results: ChangeBatchResult['results'][number]['result'][]): unknown => ({
    committed,
    results: results.map((item, index) => ({ ref: `c${index + 1}`, result: item })),
  });

  it('accepts all applied, and nothing written with the failure named', () => {
    expect(changeBatchResultIssues(nodeThenLink, result(true, applied, applied))).toEqual([]);
    const rolledBack = result(false, { status: 'skipped', reason: 'rolled_back' }, { status: 'failed', reason: 'conflict' });
    expect(changeBatchResultIssues(nodeThenLink, rolledBack)).toEqual([]);
    expect(changeBatchOutcome(nodeThenLink, result(true, applied, applied))).toBe('applied');
    expect(changeBatchOutcome(nodeThenLink, rolledBack)).toBe('rolled_back');
    const again = result(true, { status: 'skipped', reason: 'already_applied' }, { status: 'skipped', reason: 'already_applied' });
    expect(changeBatchOutcome(nodeThenLink, again)).toBe('applied');
  });

  const held = (requestId: string) => ({ status: 'sent_for_approval', requestId }) as const;
  const twoNodes = batchOf(
    { ref: 'c1', change: change(ADD_NODE, { name: 'Acme Ltd' }) },
    { ref: 'c2', change: change(ADD_NODE, { name: 'Beta Ltd' }) }
  );

  it('accepts a batch held as a whole: nothing committed, one approval request', () => {
    const whole = result(false, held('r1'), held('r1'));
    expect(changeBatchResultIssues(twoNodes, whole)).toEqual([]);
    expect(changeBatchOutcome(twoNodes, whole)).toBe('held');
  });

  it('refuses a batch that is part applied and part held, also when neither change names the other', () => {
    const part = result(true, applied, held('r1'));
    expect(changeBatchResultIssues(twoNodes, part)).toEqual(['held_but_committed']);
    expect(changeBatchOutcome(twoNodes, part)).toBeNull();
    expect(changeBatchResultIssues(twoNodes, result(true, held('r1'), held('r1')))).toEqual(['held_but_committed']);
    expect(changeBatchResultIssues(twoNodes, result(false, applied, held('r1')))).toEqual([
      'written_after_rollback',
      'rollback_without_failure',
    ]);
  });

  it('refuses a held batch with more than one approval request, or with none named', () => {
    expect(changeBatchResultIssues(twoNodes, result(false, held('r1'), held('r2')))).toEqual(['held_without_one_request']);
    expect(changeBatchResultIssues(twoNodes, result(false, held(''), held('')))).toEqual(['held_without_one_request']);
  });

  it('refuses an answer that is not one result per change, in order', () => {
    expect(changeBatchResultIssues(nodeThenLink, null)).toEqual(['shape']);
    expect(changeBatchResultIssues(nodeThenLink, { results: [] })).toEqual(['shape']);
    expect(changeBatchResultIssues(nodeThenLink, result(true, applied))).toEqual(['missing_result']);
    const swapped = { committed: true, results: [{ ref: 'c2', result: applied }, { ref: 'c1', result: applied }] };
    expect(changeBatchResultIssues(nodeThenLink, swapped)).toEqual(['missing_result']);
  });

  it('refuses a rollback that wrote something or names no failure', () => {
    const half = result(false, applied, { status: 'failed', reason: 'invalid' });
    expect(changeBatchResultIssues(nodeThenLink, half)).toEqual(['written_after_rollback']);
    const silent = result(false, { status: 'skipped', reason: 'rolled_back' }, { status: 'skipped', reason: 'rolled_back' });
    expect(changeBatchResultIssues(nodeThenLink, silent)).toEqual(['rollback_without_failure']);
  });

  it('refuses a commit that reports a failure, or a link applied to a node that was not', () => {
    const failed = result(true, applied, { status: 'failed', reason: 'error' });
    expect(changeBatchResultIssues(nodeThenLink, failed)).toEqual(['failure_after_commit']);
    const dangling = result(true, { status: 'skipped', reason: 'no_change' }, applied);
    expect(changeBatchResultIssues(nodeThenLink, dangling)).toEqual(['applied_on_unapplied']);
  });
});

describe('batch form of an operation', () => {
  const batch = defineChangeBatch({ key: 'acme.graph', applyAll: async () => ({ committed: true, results: [] }) });
  const operation = {
    key: ADD_NODE,
    resourceType: 'acme:graph',
    kind: 'create',
    labelKey: 'acme.changes.node.add',
    input: { type: 'object' },
    preview: async () => ({ status: 'refused', reason: 'forbidden' }) as const,
    apply: async () => ({ status: 'failed', reason: 'forbidden' }) as const,
  } satisfies ChangeOperationContribution;

  it('is optional, and must have applyAll when given (KADK-228)', () => {
    expect(defineChangeOperation(operation).key).toBe(ADD_NODE);
    expect(defineChangeOperation({ ...operation, batch }).batch).toBe(batch);
    const broken = { ...operation, batch: { key: 'acme.graph' } } as unknown as ChangeOperationContribution;
    expect(codeOf(() => defineChangeOperation(broken))).toBe('KADK-228');
    expect(codeOf(() => defineChangeBatch({ key: 'acme.graph' } as never))).toBe('KADK-228');
    expect(codeOf(() => defineChangeBatch({ key: '', applyAll: batch.applyAll }))).toBe('KADK-228');
  });

  it('has catalogued refusal codes', () => {
    for (const code of ['KADK-623', 'KADK-624', 'KADK-625'] as const) expect(getKadkCode(code).severity).toBe('error');
  });
});

describe('changePreviewMismatches', () => {
  const operation = { key: RENAME, fields: ['name'] };
  const asked = change(RENAME, { name: 'New name' });
  const ready = (extra: Partial<Extract<ChangePreview, { status: 'ready' }>> = {}): ChangePreview => ({
    status: 'ready',
    change: asked,
    summary: { key: 'acme.changes.rename.summary' },
    changes: [{ field: 'name', labelKey: 'acme.fields.name', from: 'Old name', to: 'New name' }],
    consequences: [],
    approval: 'none',
    targetVersion: '4',
    ...extra,
  });

  it('is empty for a preview that answers the request, and for a refusal', () => {
    expect(changePreviewMismatches(operation, asked, ready())).toEqual([]);
    expect(changePreviewMismatches(operation, asked, { status: 'refused', reason: 'forbidden' })).toEqual([]);
  });

  it('names another operation, another target, another field and other local references', () => {
    const other = { resourceType: 'acme:graph', id: 'g2' };
    expect(changePreviewMismatches(operation, asked, ready({ change: { ...asked, operation: ADD_NODE } }))).toEqual(['operation']);
    expect(changePreviewMismatches(operation, asked, ready({ change: { ...asked, target: other } }))).toEqual(['target']);
    expect(changePreviewMismatches(operation, asked, ready({ change: { ...asked, target: null } }))).toEqual(['target']);
    const owner = [{ field: 'ownerId', labelKey: 'acme.fields.owner', from: 1, to: 2 }];
    expect(changePreviewMismatches(operation, asked, ready({ changes: owner }))).toEqual(['field']);
    expect(changePreviewMismatches({ key: RENAME }, asked, ready({ changes: owner }))).toEqual([]);
    const withRef = { ...asked, args: { name: 'x', parent: { $changeRef: 'c1' } } };
    expect(changePreviewMismatches(operation, asked, ready({ change: withRef }))).toEqual(['refs']);
    expect(changePreviewMismatches({ key: ADD_NODE }, asked, ready())).toEqual(['operation']);
  });

  it('names what a host hashes: everything the user is shown, and the target version', () => {
    expect(Object.keys(previewContentToConfirm(ready()) ?? {})).toEqual([
      'change',
      'summary',
      'changes',
      'consequences',
      'approval',
      'targetVersion',
    ]);
    expect(previewContentToConfirm({ status: 'refused', reason: 'not_found' })).toBeNull();
  });
});
