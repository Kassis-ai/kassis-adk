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
      if (!may(caller)) return { committed: false, results: confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'failed', reason: 'forbidden' } })) };
      if (applied.has(confirmed.confirmationId)) return { committed: true, results: confirmed.changes.map(({ ref }) => ({ ref, result: { status: 'skipped', reason: 'already_applied' } })) };
      const draft = structuredClone(graph);
      const created = {};
      const results = [];
      let failedAt = confirmed.targetVersion === String(graph.version) ? -1 : 0;
      for (const [index, { ref, change }] of confirmed.changes.entries()) {
        if (failedAt >= 0) break;
        try {
          const id = write(draft, change, created);
          if (id) created[ref] = id;
          results.push({ ref, result: { status: 'applied', record: id ? { resourceType: 'acme:node', id } : GRAPH } });
        } catch {
          failedAt = index;
        }
      }
      if (failedAt >= 0) {
        if (options.halfWrite) Object.assign(graph, draft);
        return {
          committed: false,
          results: confirmed.changes.map(({ ref }, index) => ({
            ref,
            result: index === failedAt ? { status: 'failed', reason: 'conflict' } : options.halfWrite && index < failedAt ? { status: 'applied', record: GRAPH } : { status: 'skipped', reason: 'rolled_back' },
          })),
        };
      }
      Object.assign(graph, draft, { version: graph.version + 1 });
      applied.add(confirmed.confirmationId);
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
      preview: async (caller, request) => {
        if (!may(caller)) return { status: 'refused', reason: 'forbidden' };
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
  return { graph, operations };
}

const editor = testCaller({ permissions: ['acme.graph.edit'] });
const NODE_THEN_LINK = [
  { operation: 'acme.graph.node.add', args: { name: 'Acme Ltd' } },
  { operation: 'acme.graph.link.add', args: { from: 'n7', to: { $changeRef: 'c1' } } },
];

describe('exerciseChangeBatch', () => {
  it('previews each change in order and writes nothing unless asked', async () => {
    const { graph, operations } = graphAddon();
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor });
    expect(result.issues).toEqual([]);
    expect(result.previews).toHaveLength(2);
    expect(result.result).toBeNull();
    expect(graph).toEqual({ version: 4, name: 'Graph', nodes: ['n7'], links: [] });
  });

  it('applies a node and then its link in one write, with the id the addon made', async () => {
    const { graph, operations } = graphAddon();
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes: NODE_THEN_LINK, caller: editor, apply: true });
    expect(result.issues).toEqual([]);
    expect(result.result?.committed).toBe(true);
    expect(graph).toEqual({ version: 5, name: 'Graph', nodes: ['n7', 'n42'], links: [['n7', 'n42']] });
  });

  it('passes a batch that fails as a whole and writes nothing', async () => {
    const { graph, operations } = graphAddon();
    const changes = [{ operation: 'acme.graph.rename', args: { name: 'Renamed' } }, { operation: 'acme.graph.link.add', args: { from: 'n7', to: 'n99' } }];
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes, caller: editor, apply: true });
    expect(result.issues).toEqual([]);
    expect(result.result?.committed).toBe(false);
    expect(graph.name).toBe('Graph');
  });

  it('fails a batch that keeps the first change when the second fails', async () => {
    const { operations } = graphAddon({ halfWrite: true });
    const changes = [{ operation: 'acme.graph.rename', args: { name: 'Renamed' } }, { operation: 'acme.graph.link.add', args: { from: 'n7', to: 'n99' } }];
    const result = await exerciseChangeBatch(operations, { target: GRAPH, changes, caller: editor, apply: true });
    expect(result.issues).toEqual(['applyAll result: written_after_rollback']);
  });

  it('fails a reference to a later change, or to a change that creates nothing', async () => {
    const { operations } = graphAddon();
    const later = await exerciseChangeBatch(operations, { target: GRAPH, changes: [...NODE_THEN_LINK].reverse(), caller: editor, apply: true });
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
