import { testCaller } from './exercise.mjs';
import { exerciseOutsiders } from './outsiders.mjs';

const VIEW = 'acme.alerts.view';
const RECORD = { id: 'a1', title: 'Secret title', status: 'failed' };
const manifest = {
  resourceTypes: [
    { type: 'acme:alert', label: 'Alert', abilities: { search: true, preview: true }, viewPermissions: [VIEW] },
  ],
};
const insider = testCaller({ permissions: [VIEW] });
const holds = (caller) => caller.permissions.includes(VIEW);

const closed = {
  open: async (caller) => (holds(caller) ? RECORD : null),
  search: async (caller) => ({ items: holds(caller) ? [RECORD] : [], total: holds(caller) ? 1 : 0 }),
  preview: async (caller) => {
    if (!holds(caller)) throw new Error('forbidden');
    return RECORD;
  },
};

const run = (handlers, extra = {}) =>
  exerciseOutsiders({ manifest, records: { 'acme:alert': { insider, handlers, ...extra } } });

describe('exerciseOutsiders', () => {
  it('passes a type whose handlers refuse an outsider or answer with nothing', async () => {
    const report = await run(closed);
    expect(report.issues).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.checked).toEqual([
      { type: 'acme:alert', handler: 'open', outsider: 'nothing', insider: 'answered' },
      { type: 'acme:alert', handler: 'search', outsider: 'nothing', insider: 'answered' },
      { type: 'acme:alert', handler: 'preview', outsider: 'refused', insider: 'answered' },
    ]);
  });

  it('fails each handler that answers an outsider, without quoting the record', async () => {
    const report = await run({ ...closed, open: async () => RECORD, related: async () => [RECORD] });
    expect(report.issues).toEqual([
      'acme:alert: open answered an outsider',
      'acme:alert: related answered an outsider',
    ]);
    expect(JSON.stringify(report)).not.toContain('Secret title');
  });

  it('does not take a record status for a refusal', async () => {
    const report = await run({ ...closed, open: async () => ({ status: 'refused', name: 'x' }) });
    expect(report.issues).toEqual(['acme:alert: open answered an outsider']);
    const failed = await run({ ...closed, open: async () => ({ success: false, name: 'nightly run' }) });
    expect(failed.issues).toEqual(['acme:alert: open answered an outsider']);
  });

  it('fails a handler that gives the insider nothing, so a broken test cannot pass', async () => {
    const report = await run({ ...closed, open: async () => null });
    expect(report.issues).toEqual(['acme:alert: open gave the insider no record (nothing)']);
  });

  it('reads routes by status and response body', async () => {
    const route = (answer) => async (caller) => (holds(caller) ? { status: 200, body: { success: true, data: [RECORD] } } : answer);
    const outsider = async (answer) => (await run({ ...closed, open: route(answer) })).checked[0]?.outsider;
    expect(await outsider({ status: 403, body: { error: 'no' } })).toBe('refused');
    expect(await outsider({ status: 200, body: { success: true, data: [] } })).toBe('nothing');
    expect(await outsider({ status: 200, body: { success: false, error: 'no' } })).toBe('refused');
    expect(await outsider({ status: 200, body: { success: true, data: [RECORD] } })).toBe('answered');
    const broken = await run({ ...closed, open: route({ status: 500, body: {} }) });
    expect(broken.issues).toEqual(['acme:alert: open failed with an error for an outsider instead of refusing']);
  });

  it('reads the refusals of a change preview and a change apply', async () => {
    const report = await run({
      ...closed,
      changePreview: async (caller) => (holds(caller) ? { status: 'ready' } : { status: 'refused', reason: 'not_found' }),
      changeApply: async (caller) => (holds(caller) ? { status: 'applied', record: null } : { status: 'failed', reason: 'forbidden' }),
    });
    expect(report.issues).toEqual([]);
  });

  it('runs the outsider before the insider', async () => {
    const order = [];
    await run({ ...closed, open: async (caller) => (order.push(holds(caller) ? 'insider' : 'outsider'), closed.open(caller)) });
    expect(order).toEqual(['outsider', 'insider']);
  });

  it('uses sees when an answer is never empty', async () => {
    const open = async (caller) => ({ note: 'always here', record: holds(caller) ? RECORD : null });
    expect((await run({ ...closed, open })).ok).toBe(false);
    const sees = (answer) => JSON.stringify(answer).includes(RECORD.id);
    expect((await run({ ...closed, open }, { sees })).issues).toEqual([]);
  });

  it('asks for every declared type and every required handler', async () => {
    const none = await exerciseOutsiders({ manifest, records: {} });
    expect(none.issues).toEqual(['acme:alert: no outsider check was given']);
    const partial = await run({ open: closed.open, search: closed.search });
    expect(partial.issues).toEqual(['acme:alert: no preview handler was given, and skip gives no reason']);
    const skipped = await run({ open: closed.open, search: closed.search }, { skip: { preview: 'served by the host' } });
    expect(skipped.ok).toBe(true);
    const unknown = await exerciseOutsiders({
      manifest,
      records: { 'acme:alert': { insider, handlers: closed }, 'acme:other': { insider, handlers: closed } },
    });
    expect(unknown.issues).toEqual(['acme:other is not a record type of the manifest']);
    expect((await exerciseOutsiders({ manifest: {}, records: {} })).ok).toBe(false);
  });
});
