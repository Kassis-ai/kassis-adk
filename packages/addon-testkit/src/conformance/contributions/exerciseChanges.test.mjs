import { assertUserCaller, defineChangeBatch, defineChangeOperation, resolveChangeLocalRefs } from '@kassis/addon-sdk';

import { exerciseChangeBatch, exerciseChangeOperation } from './exerciseChanges.mjs';
import { testCaller } from './exerciseShared.mjs';

const GRAPH = { resourceType: 'acme:graph', id: 'g1' };
const NOTE = { resourceType: 'acme:note', id: 'n1' };

function ready(change, extra = {}) {
  return {
    status: 'ready',
    change,
    summary: { key: 'acme.changes.summary' },
    changes: [{ field: 'title', labelKey: 'acme.fields.title', from: 'Old title', to: 'New title' }],
    consequences: [],
    approval: 'none',
    targetVersion: '4',
    ...extra,
  };
}

function editNote(answer) {
  return defineChangeOperation({
    key: 'acme.note.edit',
    resourceType: 'acme:note',
    kind: 'update',
    labelKey: 'acme.changes.note.edit',
    input: { type: 'object' },
    fields: ['title'],
    preview: async (caller, request) => (assertUserCaller(caller, 'preview'), answer(request)),
    apply: async (caller) => (assertUserCaller(caller, 'apply'), { status: 'applied', record: null }),
  });
}

const exercise = (answer) => exerciseChangeOperation(editNote(answer), { target: NOTE, args: { title: 'New title' } });

describe('a preview must answer what was asked', () => {
  it('passes a preview of the asked operation and target', async () => {
    expect((await exercise((request) => ready(request))).issues).toEqual([]);
  });

  it('fails a preview that names another operation', async () => {
    const result = await exercise((request) => ready({ ...request, operation: 'acme.note.delete' }));
    expect(result.issues).toEqual(['preview.change.operation must be the operation that was asked for']);
  });

  it('fails a preview that names another target', async () => {
    const result = await exercise((request) => ready({ ...request, target: { resourceType: 'acme:note', id: 'n2' } }));
    expect(result.issues).toEqual(['preview.change.target must be the target that was asked for']);
  });

  it('fails a preview that changes a field outside fields, or shows no value for an update', async () => {
    const owner = [{ field: 'ownerId', labelKey: 'acme.fields.owner', from: 1, to: 2 }];
    expect((await exercise((request) => ready(request, { changes: owner }))).issues).toEqual([
      'each change must name a field listed in fields',
    ]);
    expect((await exercise((request) => ready(request, { changes: [] }))).issues).toEqual([
      'an update preview must show at least one old and new value',
    ]);
  });

  it('fails when the preview refused the test caller, because nothing was checked', async () => {
    const result = await exercise(() => ({ status: 'refused', reason: 'forbidden' }));
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toContain('preview refused the caller');
  });
});

/** A graph addon: add a node, link it, rename the graph. One batch form for all three. */
function graphAddon(options = {}) {
  const graph = { version: 4, name: 'Graph', nodes: ['n7'], links: [] };
  const applied = new Set();
  const contexts = [];
  const held = (confirmed) => confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'sent_for_approval', requestId: 'r1' } }));
  const may = (caller) => assertUserCaller(caller, 'acme.graph').permissions.includes('acme.graph.edit');
  const write = (state, change, created) => {
    const args = resolveChangeLocalRefs(change.args, created);
    if (change.operation === 'acme.graph.node.add') {
      const id = `n${state.nodes.length + 41}`;
      state.nodes.push(id);
      return id;
    }
    if (change.operation === 'acme.graph.link.add') {
      if (!state.nodes.includes(args.to)) throw new Error('unknown node');
      state.links.push([args.from, args.to]);
    } else state.name = args.name;
    return null;
  };
  const batch = defineChangeBatch({
    key: 'acme.graph',
    applyAll: async (caller, confirmed) => {
      if (!may(caller) && !(options.noAccessRecheck && assertUserCaller(caller, 'acme.graph'))) return { committed: false, results: confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'failed', reason: 'forbidden' } })) };
      if (applied.has(confirmed.confirmationId) && options.repeat) return options.repeat(confirmed, held);
      if (applied.has(confirmed.confirmationId) && !options.noDedupe) return { committed: true, results: confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'skipped', reason: 'already_applied' } })) };
      const draft = structuredClone(graph);
      const created = {};
      const results = [];
      let failedAt = confirmed.targetVersion === String(graph.version) || options.ignoreVersion ? -1 : 0;
      if (failedAt < 0 && options.held) return (options.repeat && applied.add(confirmed.confirmationId), { committed: false, results: held(confirmed) });
      for (const [index, { ref, change }] of confirmed.changes.entries()) {
        if (failedAt >= 0) break;
        try {
          const id = options.claimAll && index > 0 ? null : write(draft, change, created);
          if (id) created[ref] = id;
          results.push({ ref, result: { status: 'applied', record: id ? { resourceType: 'acme:node', id } : GRAPH } });
        } catch {
          failedAt = index;
        }
      }
      if (failedAt >= 0) {
        if (options.halfWrite || options.halfWriteSilent) Object.assign(graph, draft);
        return {
          committed: false,
          results: confirmed.changes.map(({ ref }, index) => ({
            ref,
            result: index === failedAt ? { status: 'failed', reason: 'conflict' } : options.halfWrite && index < failedAt ? { status: 'applied', record: GRAPH } : { status: 'skipped', reason: 'rolled_back' },
          })),
        };
      }
      Object.assign(graph, draft, { version: graph.version + (options.noVersionBump ? 0 : 1) });
      applied.add(confirmed.confirmationId);
      if (options.partHeld) results[results.length - 1] = held(confirmed)[results.length - 1];
      return { committed: true, results };
    },
  });
  const operation = (key, kind, extra = {}) =>
    defineChangeOperation({
      key,
      resourceType: 'acme:graph',
      kind,
      labelKey: `${key}.label`,
      input: { type: 'object' },
      preview: async (caller, asked, context) => {
        if (!may(caller)) return { status: 'refused', reason: 'forbidden' };
        contexts.push(context);
        const request = typeof asked.args.name === 'string' ? { ...asked, args: { ...asked.args, name: asked.args.name.trim() } } : asked;
        const rows = kind === 'update' ? [{ field: 'name', labelKey: 'acme.fields.name', from: graph.name, to: request.args.name }] : [];
        return ready(request, { changes: rows, targetVersion: options.movingVersion ? String((graph.version += 1)) : String(graph.version) });
      },
      apply: async (caller) => (assertUserCaller(caller, key), { status: 'failed', reason: 'invalid' }),
      batch: options.ownBatch ? defineChangeBatch({ key: 'acme.graph', applyAll: batch.applyAll }) : batch,
      ...extra,
    });
  const operations = [
    operation('acme.graph.node.add', 'create'),
    operation('acme.graph.link.add', 'create'),
    operation('acme.graph.rename', 'update', { fields: ['name'] }),
  ];
  const reads = {
    snapshot: () => structuredClone(graph),
    shows: (ref, state) => (ref === 'c1' ? state.nodes.includes('n42') || state.name === 'Renamed' : state.links.some(([, to]) => to === 'n42' || to === 'n99')),
  };
  return { graph, operations, contexts, reads };
}

const editor = testCaller({ permissions: ['acme.graph.edit'] });
const NODE_THEN_LINK = [
  { operation: 'acme.graph.node.add', args: { name: 'Acme Ltd' } },
  { operation: 'acme.graph.link.add', args: { from: 'n7', to: { $changeRef: 'c1' } } },
];

const RENAME_THEN_BAD_LINK = [{ operation: 'acme.graph.rename', args: { name: 'Renamed' } }, { operation: 'acme.graph.link.add', args: { from: 'n7', to: 'n99' } }];

/** Applies the node and its link on an addon built with `options`. */
async function applied(options = {}, input = {}) {
  const addon = graphAddon(options);
  const result = await exerciseChangeBatch(addon.operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor, apply: true, ...addon.reads, ...input });
  return { ...addon, result };
}

describe('exerciseChangeBatch', () => {
  it('previews each change in order and writes nothing unless asked', async () => {
    const { graph, operations } = graphAddon();
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor });
    expect(result.issues).toEqual([]);
    expect(result.previews).toHaveLength(2);
    expect(result.result).toBeNull();
    expect(result.checked).toEqual([]);
    expect(graph).toEqual({ version: 4, name: 'Graph', nodes: ['n7'], links: [] });
  });

  it('applies a node and then its link in one write, with the id the addon made', async () => {
    const { graph, result } = await applied();
    expect(result.issues).toEqual([]);
    expect(result.result?.committed).toBe(true);
    expect(result.checked).toEqual(['moved_version', 'outsider', 'apply', 'second_apply']);
    expect(graph).toEqual({ version: 5, name: 'Graph', nodes: ['n7', 'n42'], links: [['n7', 'n42']] });
  });

  it('hands applyAll and the later previews the previewed change, not the request', async () => {
    const { graph, operations, contexts, reads } = graphAddon();
    const changes = [{ operation: 'acme.graph.rename', args: { name: '  Renamed  ' } }, { operation: 'acme.graph.node.add', args: { name: 'x' } }];
    const shows = (ref, state) => (ref === 'c1' ? state.name === 'Renamed' : state.nodes.includes('n42'));
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes, caller: editor, apply: true, ...reads, shows });
    expect(result.issues).toEqual([]);
    expect(graph.name).toBe('Renamed');
    expect(contexts[1].earlier[0].change.args).toEqual({ name: 'Renamed' });
  });

  it('needs snapshot and shows to apply, and a reason to skip the outsider', async () => {
    const { graph, operations, reads } = graphAddon();
    const blind = await exerciseChangeBatch(operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor, apply: true });
    expect(blind.issues).toEqual([
      'apply: true needs snapshot(): the state of the target, read from the test data',
      'apply: true needs shows(ref, state): whether that state shows the change',
    ]);
    const noReason = await exerciseChangeBatch(operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor, apply: true, ...reads, skipOutsider: ' ' });
    expect(noReason.issues).toEqual(['skipOutsider needs a written reason']);
    const always = await exerciseChangeBatch(operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor, apply: true, ...reads, shows: () => true });
    expect(always.issues[0]).toBe('c1: shows() is already true before the apply, so it proves nothing');
    expect(graph.version).toBe(4);
    const skipped = await applied({}, { skipOutsider: 'the test data has one user' });
    expect(skipped.result.issues).toEqual([]);
    expect(skipped.result.checked).toEqual(['moved_version', 'apply', 'second_apply']);
  });

  it('fails a handler that writes the first change only and reports every change as applied', async () => {
    const { result } = await applied({ claimAll: true });
    expect(result.issues).toEqual(['c2: reported as applied, and the state does not show it']);
  });

  it('fails a handler that ignores the target version', async () => {
    const { result } = await applied({ ignoreVersion: true });
    expect(result.issues).toEqual([
      'applyAll must commit nothing and report conflict when the target version has moved',
      'applyAll wrote although the target version had moved',
    ]);
    expect(result.result).toBeNull();
  });

  it('fails a handler that does not recheck access', async () => {
    const { result } = await applied({ noAccessRecheck: true });
    expect(result.issues).toEqual([
      'applyAll answered a caller who may not change the record',
      'applyAll wrote for a caller who may not change the record',
    ]);
  });

  it('fails a handler that does not know a confirmation it already applied', async () => {
    const { result } = await applied({ noDedupe: true });
    expect(result.issues).toEqual(['a second applyAll with the same confirmationId must answer committed: true with already_applied for every change']);
    const twice = await applied({ noDedupe: true, noVersionBump: true });
    expect(twice.result.issues).toEqual([
      'a second applyAll with the same confirmationId must answer committed: true with already_applied for every change',
      'a second applyAll with the same confirmationId wrote again',
    ]);
  });

  it('says so when the batch fails as a whole, and sees that nothing was written', async () => {
    const { graph, operations, reads } = graphAddon();
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes: RENAME_THEN_BAD_LINK, caller: editor, apply: true, ...reads });
    expect(result.issues).toEqual(['applyAll did not apply the batch: use test data on which the changes can be made, or say expectRollback']);
    expect(result.result?.committed).toBe(false);
    expect(graph.name).toBe('Graph');
  });

  it('passes a batch that is expected to roll back and writes nothing, and fails one that is applied instead', async () => {
    const { graph, operations, reads } = graphAddon();
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes: RENAME_THEN_BAD_LINK, caller: editor, apply: true, ...reads, expectRollback: true });
    expect(result.issues).toEqual([]);
    expect(result.checked).toEqual(['moved_version', 'outsider', 'rollback']);
    expect(graph.name).toBe('Graph');
    const fine = await applied({}, { expectRollback: true });
    expect(fine.result.issues).toEqual(['applyAll must commit nothing for a batch with a change that cannot be made']);
  });

  it('fails a batch that keeps the first change when the second fails, whatever it reports', async () => {
    const run = async (options) => {
      const { operations, reads } = graphAddon(options);
      return exerciseChangeBatch(operations, { target: GRAPH, changes: RENAME_THEN_BAD_LINK, caller: editor, apply: true, ...reads });
    };
    expect((await run({ halfWrite: true })).issues).toEqual(['applyAll result: written_after_rollback']);
    expect((await run({ halfWriteSilent: true })).issues).toEqual([
      'applyAll wrote although it reported that nothing was committed',
      'applyAll did not apply the batch: use test data on which the changes can be made, or say expectRollback',
    ]);
    const expected = graphAddon({ halfWriteSilent: true });
    const silent = await exerciseChangeBatch(expected.operations, { target: GRAPH, changes: RENAME_THEN_BAD_LINK, caller: editor, apply: true, ...expected.reads, expectRollback: true });
    expect(silent.issues).toEqual(['applyAll wrote although it reported that nothing was committed']);
  });

  it('passes a batch held as a whole, and fails one that is part applied and part held', async () => {
    const whole = await applied({ held: true });
    expect(whole.result.issues).toEqual([]);
    expect(whole.result.checked).toEqual(['moved_version', 'outsider', 'held', 'second_apply']);
    expect(whole.graph.version).toBe(4);
    const part = await applied({ partHeld: true });
    expect(part.result.issues).toEqual(['applyAll result: held_but_committed']);
  });

  it('wants a repeat to report the present state: held with the same request, or already applied', async () => {
    const skippedAll = (confirmed) => confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'skipped', reason: 'already_applied' } }));
    const heldAgain = await applied({ held: true, repeat: (confirmed, held) => ({ committed: false, results: held(confirmed) }) });
    expect(heldAgain.result.issues).toEqual([]);
    const done = await applied({ repeat: (confirmed) => ({ committed: true, results: skippedAll(confirmed) }) });
    expect(done.result.issues).toEqual([]);
    const claimed = await applied({ held: true, repeat: (confirmed) => ({ committed: true, results: skippedAll(confirmed) }) });
    expect(claimed.result.issues).toEqual(['a second applyAll on a batch held for approval claimed it is applied, while the approval still waits']);
    expect(claimed.graph.version).toBe(4);
  });

  it('fails a repeat that is held and committed, a held repeat with another request, and already applied without committed', async () => {
    const skippedAll = (confirmed) => confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'skipped', reason: 'already_applied' } }));
    const heldIssue = ['a second applyAll on a batch held for approval must answer sent_for_approval with the same requestId and committed: false'];
    const committed = await applied({ held: true, repeat: (confirmed, held) => ({ committed: true, results: held(confirmed) }) });
    expect(committed.result.issues).toEqual(heldIssue);
    const other = await applied({ held: true, repeat: (confirmed) => ({ committed: false, results: confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'sent_for_approval', requestId: 'r2' } })) }) });
    expect(other.result.issues).toEqual(heldIssue);
    const uncommitted = await applied({ repeat: (confirmed) => ({ committed: false, results: skippedAll(confirmed) }) });
    expect(uncommitted.result.issues).toEqual(['a second applyAll with the same confirmationId must answer committed: true with already_applied for every change']);
  });

  it('fails a reference to a later change, or to a change that creates nothing', async () => {
    const { operations, reads } = graphAddon();
    const later = await exerciseChangeBatch(operations, { target: GRAPH, changes: [...NODE_THEN_LINK].reverse(), caller: editor, apply: true, ...reads });
    expect(later.issues).toEqual(['batch: unknown_ref']);
    expect(later.result).toBeNull();
    const onRename = [{ operation: 'acme.graph.rename', args: { name: 'x' } }, NODE_THEN_LINK[1]];
    expect((await exerciseChangeBatch(operations, { target: GRAPH, changes: onRename, caller: editor })).issues).toEqual(['batch: ref_not_create']);
  });

  it('fails operations that do not share one batch object, or have none', async () => {
    const own = await exerciseChangeBatch(graphAddon({ ownBatch: true }).operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor });
    expect(own.issues).toEqual(['every operation must carry the same batch object']);
    const { batch: _batch, ...single } = graphAddon().operations[0];
    expect((await exerciseChangeBatch([single], { target: GRAPH, changes: [NODE_THEN_LINK[0]], caller: editor })).issues).toEqual(['each operation must carry a batch']);
  });

  it('fails an applyAll that answers without a signed-in user', async () => {
    const { operations } = graphAddon();
    const open = defineChangeBatch({ key: 'acme.graph', applyAll: async () => ({ committed: true, results: [] }) });
    const result = await exerciseChangeBatch(operations.map((item) => ({ ...item, batch: open })), { target: GRAPH, changes: NODE_THEN_LINK, caller: editor });
    expect(result.issues).toEqual(['applyAll answered without a caller', 'applyAll answered a service caller']);
  });

  it('fails previews that saw two versions of the target, and a caller the preview refuses', async () => {
    const moving = await exerciseChangeBatch(graphAddon({ movingVersion: true }).operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor });
    expect(moving.issues).toEqual(['the previews of one batch must return one targetVersion']);
    const refused = await exerciseChangeBatch(graphAddon().operations, { target: GRAPH, changes: NODE_THEN_LINK });
    expect(refused.ok).toBe(false);
    expect(refused.issues[0]).toContain('c1: preview refused the caller');
  });

  it('asks for a target, changes and known operations', async () => {
    const { operations } = graphAddon();
    expect((await exerciseChangeBatch(operations, {})).issues).toEqual(['target is required', 'changes are required']);
    const unknown = await exerciseChangeBatch(operations, { target: GRAPH, changes: [{ operation: 'acme.graph.clear' }], caller: editor });
    expect(unknown.issues).toContain('c1: acme.graph.clear is not one of the operations');
  });
});
