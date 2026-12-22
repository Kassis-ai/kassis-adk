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
/** The record's own rule: the permission, and the person is on the alert's team. */
const allowed = (caller) => holds(caller) && caller.principal.userId === insider.principal.userId;
const sees = (answer) => JSON.stringify(answer).includes(RECORD.title);

const closed = {
  open: async (caller) => (allowed(caller) ? RECORD : null),
  search: async (caller) => ({ items: allowed(caller) ? [RECORD] : [], total: allowed(caller) ? 1 : 0 }),
  preview: async (caller) => {
    if (!allowed(caller)) throw new Error('forbidden');
    return RECORD;
  },
};

const run = (handlers, extra = {}) =>
  exerciseOutsiders({ manifest, records: { 'acme:alert': { insider, handlers, ...extra } } });

/** Gives the outsiders `answer` and the insider the record. */
const openWith = (answer, extra) =>
  run({ ...closed, open: async (caller) => (allowed(caller) ? RECORD : typeof answer === 'function' ? answer() : answer) }, extra);

describe('exerciseOutsiders', () => {
  it('passes a type whose handlers refuse both outsiders or answer them with nothing', async () => {
    const report = await run(closed);
    expect(report.issues).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.checked).toEqual([
      { type: 'acme:alert', handler: 'open', outsider: 'nothing', permissionOutsider: 'nothing', insider: 'answered' },
      { type: 'acme:alert', handler: 'search', outsider: 'nothing', permissionOutsider: 'nothing', insider: 'answered' },
      { type: 'acme:alert', handler: 'preview', outsider: 'refused', permissionOutsider: 'refused', insider: 'answered' },
    ]);
  });

  it('fails each handler that answers an outsider, without quoting the record', async () => {
    const report = await run({ ...closed, open: async () => RECORD, related: async () => [RECORD] });
    expect(report.issues).toEqual([
      'acme:alert: open answered an outsider',
      'acme:alert: open answered an outsider who holds the view permission but may not open the record',
      'acme:alert: related answered an outsider',
      'acme:alert: related answered an outsider who holds the view permission but may not open the record',
    ]);
    expect(JSON.stringify(report)).not.toContain('Secret title');
  });

  it('fails a handler that checks the view permission and never the record', async () => {
    const report = await run({ ...closed, open: async (caller) => (holds(caller) ? RECORD : null) });
    expect(report.issues).toEqual([
      'acme:alert: open answered an outsider who holds the view permission but may not open the record',
    ]);
    expect(report.checked[0]).toMatchObject({ outsider: 'nothing', permissionOutsider: 'answered', insider: 'answered' });
  });

  it('gives the second outsider every view permission of the type and another user id than the insider', async () => {
    const seen = [];
    await run({ ...closed, open: async (caller) => (seen.push(caller), closed.open(caller)) });
    const [first, second, last] = seen;
    expect(first.permissions).toEqual([]);
    expect(second.permissions).toEqual([VIEW]);
    expect(last).toBe(insider);
    expect(new Set([first.principal.userId, second.principal.userId, insider.principal.userId]).size).toBe(3);
    const taken = testCaller({ principal: { kind: 'user', userId: 9002, email: null }, permissions: [VIEW] });
    const ids = [];
    await exerciseOutsiders({
      manifest,
      records: { 'acme:alert': { insider: taken, handlers: { ...closed, open: async (caller) => (ids.push(caller.principal.userId), caller === taken ? RECORD : null) }, skip: { search: 'x', preview: 'x' } } },
    });
    expect(ids).toEqual([9001, 9102, 9002]);
  });

  it('leaves the second outsider out only with a written reason', async () => {
    const byPermission = { open: async (caller) => (holds(caller) ? RECORD : null) };
    const skip = { search: 'not searched', preview: 'no preview' };
    const stated = await run(byPermission, { skip, skipPermissionOutsider: 'every holder of the permission may open every alert' });
    expect(stated.issues).toEqual([]);
    expect(stated.checked[0]?.permissionOutsider).toBe('skipped');
    const blank = await run(byPermission, { skip, skipPermissionOutsider: ' ' });
    expect(blank.issues).toEqual(['acme:alert: skipPermissionOutsider gives no reason']);
    const own = await run(byPermission, { skip, permissionOutsider: testCaller({ permissions: [VIEW], departmentIds: [4] }) });
    expect(own.issues).toHaveLength(1);
  });

  it('asks for a second outsider when the type lists no view permission', async () => {
    const bare = { resourceTypes: [{ type: 'acme:alert', label: 'Alert', abilities: {} }] };
    const records = { 'acme:alert': { insider, handlers: { open: closed.open } } };
    const report = await exerciseOutsiders({ manifest: bare, records });
    expect(report.issues).toEqual([
      'acme:alert: the manifest lists no view permission, so give permissionOutsider (a signed-in person who is not on the record) or a reason in skipPermissionOutsider',
    ]);
    records['acme:alert'].permissionOutsider = testCaller({ principal: { kind: 'user', userId: 12, email: null } });
    expect((await exerciseOutsiders({ manifest: bare, records })).issues).toEqual([]);
  });

  it('reads the whole answer: a count, a facet or paging that tells of the record is an answer', async () => {
    const outsider = async (answer) => (await openWith(answer)).checked[0]?.outsider;
    expect(await outsider({ success: true, data: [], pagination: { total: 1 } })).toBe('answered');
    expect(await outsider({ success: true, data: [], facets: { title: ['Secret title'] } })).toBe('answered');
    expect(await outsider({ status: 200, body: { success: true, data: [], total: 1 } })).toBe('answered');
    expect(await outsider({ status: 200, body: { success: true, data: [] }, record: RECORD })).toBe('answered');
    expect(await outsider({ status: 200, headers: { 'X-Total-Count': '1' }, body: { success: true, data: [] } })).toBe('answered');
    expect(await outsider({ status: 200, headers: new Map([['content-range', 'items 0-0/1']]), body: [] })).toBe('answered');
    expect(await outsider({ status: 200, headers: { 'x-total-count': '0', 'content-range': 'items */0', 'content-type': 'application/json' }, body: { success: true, data: [] } })).toBe('nothing');
    expect(await outsider({ success: true, data: [], pagination: { page: 1, limit: 20, total: 0 } })).toBe('nothing');
    expect(await outsider({ items: [], total: 0, page: 2, pageSize: 50 })).toBe('nothing');
  });

  it('fails a refusal that carries more than a code and a message', async () => {
    const issue = 'acme:alert: open refused an outsider with more than a code and a message';
    const leaky = async (answer) => (await openWith(answer)).issues.includes(issue);
    expect(await leaky({ status: 403, body: { record: RECORD } })).toBe(true);
    expect(await leaky({ status: 404, body: { error: 'not found', title: 'Secret title' } })).toBe(true);
    expect(await leaky({ success: false, error: 'forbidden', details: RECORD })).toBe(true);
    expect(await leaky({ status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'no' } } })).toBe(false);
    expect(await leaky({ status: 403, body: { error: 'no' }, record: RECORD })).toBe(true);
    expect(await leaky({ status: 403, statusText: 'Forbidden', ok: false, headers: { 'content-type': 'application/json' }, body: { error: 'no' } })).toBe(false);
    expect(await leaky({ status: 403, body: 'Forbidden' })).toBe(false);
    expect(await leaky({ success: false, error: 'forbidden', details: null })).toBe(false);
    expect(await leaky(() => { throw Object.assign(new Error('forbidden'), { status: 403, code: 'FORBIDDEN' }); })).toBe(false);
    const appError = { statusCode: 404, status: 404, isOperational: true, resource: 'Alert', resourceId: 'a1' };
    expect(await leaky(() => { throw Object.assign(new Error('Alert not found'), appError); })).toBe(false);
    expect(await leaky({ status: 404, body: { success: false, error: 'Alert not found', code: 'NOT_FOUND', requestId: 'r-1' } })).toBe(false);
    expect(await leaky(() => { throw Object.assign(new Error('Alert not found'), { resource: RECORD }); })).toBe(true);
    expect(await leaky({ status: 404, body: { success: false, error: 'Alert not found', requestId: { record: RECORD } } })).toBe(true);
    expect(await leaky(() => { throw Object.assign(new Error('forbidden'), { details: RECORD }); })).toBe(true);
    expect(JSON.stringify(await openWith({ status: 403, body: { record: RECORD } }))).not.toContain('Secret title');
  });

  it('asks sees about refusals and thrown errors too', async () => {
    const thrown = () => { throw new Error(`no access to ${RECORD.title}`); };
    expect((await openWith(thrown)).issues).toEqual([]);
    expect((await openWith(thrown, { sees })).issues).toEqual([
      'acme:alert: open answered an outsider',
      'acme:alert: open answered an outsider who holds the view permission but may not open the record',
    ]);
    const body = { status: 403, body: { error: `no access to ${RECORD.title}` } };
    expect((await openWith(body)).issues).toEqual([]);
    expect((await openWith(body, { sees })).checked[0]?.outsider).toBe('answered');
    expect((await run(closed, { sees })).issues).toEqual([]);
  });

  it('does not take a program error for a refusal', async () => {
    const report = await openWith(() => undefined.title);
    expect(report.issues).toEqual([
      'acme:alert: open failed with an error for an outsider instead of refusing',
      'acme:alert: open failed with an error for an outsider who holds the view permission but may not open the record instead of refusing',
    ]);
  });

  it('does not take a record status for a refusal', async () => {
    const report = await openWith({ status: 'refused', name: 'x' });
    expect(report.checked[0]?.outsider).toBe('answered');
    const failed = await openWith({ success: false, name: 'nightly run' });
    expect(failed.checked[0]?.outsider).toBe('answered');
  });

  it('fails a handler that gives the insider nothing, so a broken test cannot pass', async () => {
    const report = await run({ ...closed, open: async () => null });
    expect(report.issues).toEqual(['acme:alert: open gave the insider no record (nothing)']);
  });

  it('reads routes by status and response body', async () => {
    const route = (answer) => async (caller) => (allowed(caller) ? { status: 200, body: { success: true, data: [RECORD] } } : answer);
    const outsider = async (answer) => (await run({ ...closed, open: route(answer) })).checked[0]?.outsider;
    expect(await outsider({ status: 403, body: { error: 'no' } })).toBe('refused');
    expect(await outsider({ status: 200, body: { success: true, data: [] } })).toBe('nothing');
    expect(await outsider({ status: 200, body: { success: false, error: 'no' } })).toBe('refused');
    expect(await outsider({ status: 200, body: { success: true, data: [RECORD] } })).toBe('answered');
    const broken = await run({ ...closed, open: route({ status: 500, body: {} }) });
    expect(broken.issues[0]).toBe('acme:alert: open failed with an error for an outsider instead of refusing');
  });

  it('reads the refusals of a change preview, a change apply and a batch', async () => {
    const steps = (preview, apply, applyAll) => ({
      ...closed,
      changePreview: async (caller) => (allowed(caller) ? { status: 'ready' } : preview),
      changeApply: async (caller) => (allowed(caller) ? { status: 'applied', record: null } : apply),
      changeApplyAll: async (caller) => (allowed(caller) ? { committed: true, results: [{ ref: 'c1', result: { status: 'applied', record: null } }] } : applyAll),
    });
    const rolledBack = { committed: false, results: [{ ref: 'c1', result: { status: 'failed', reason: 'forbidden' } }] };
    const bare = await run(steps({ status: 'refused', reason: 'not_found' }, { status: 'failed', reason: 'forbidden', text: { key: 'acme.errors.forbidden' } }, rolledBack));
    expect(bare.issues).toEqual([]);
    const named = await run(
      steps(
        { status: 'refused', reason: 'forbidden', text: { key: 'acme.errors.forbidden', params: { title: 'Secret title' } } },
        { status: 'failed', reason: 'forbidden', record: RECORD },
        { committed: false, results: [{ ref: 'c1', result: { status: 'failed', reason: 'conflict', current: RECORD } }] }
      )
    );
    expect(named.issues.filter((line) => !line.includes('who holds'))).toEqual([
      'acme:alert: changePreview refused an outsider with more than a code and a message',
      'acme:alert: changeApply refused an outsider with more than a code and a message',
      'acme:alert: changeApplyAll refused an outsider with more than a code and a message',
    ]);
  });

  it('runs both outsiders before the insider', async () => {
    const order = [];
    await run({ ...closed, open: async (caller) => (order.push(allowed(caller) ? 'insider' : 'outsider'), closed.open(caller)) });
    expect(order).toEqual(['outsider', 'outsider', 'insider']);
  });

  it('uses sees when an answer is never empty', async () => {
    const open = async (caller) => ({ note: 'always here', record: allowed(caller) ? RECORD : null });
    expect((await run({ ...closed, open })).ok).toBe(false);
    expect((await run({ ...closed, open }, { sees: (answer) => JSON.stringify(answer).includes(RECORD.id) })).issues).toEqual([]);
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
