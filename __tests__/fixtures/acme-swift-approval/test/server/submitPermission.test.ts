import assert from 'node:assert/strict';
import path from 'node:path';
import { it } from 'node:test';
import { createTestContext } from '@kassis/addon-testkit';
import { createDispatcher } from '../../dist/server/index.js';
import { createMemoryData } from '../memoryData.ts';

it('AT-01 refuses a viewer before parsing or writing and checks the host-issued caller', async () => {
  const ctx = createTestContext({
    addonId: 'acme-swift-approval',
    manifestPath: path.resolve(import.meta.dirname, '../../manifest.json'),
  });
  const memory = createMemoryData();
  ctx.data = memory;
  const caller = { kind: 'user', userId: 42, email: 'viewer@example.com' };
  let grant = false;
  let checks = 0;
  ctx.core.users.hasPermission = async (principal, id, permission) => {
    checks++;
    assert.equal(principal, caller);
    assert.equal(id, 42);
    assert.equal(permission, 'acme-swift-approval.ingest');
    return grant;
  };
  const statuses: number[] = [];
  const response = {
    status(code: number) { statuses.push(code); return this; },
    json() {},
  };
  const dispatch = createDispatcher(ctx);
  const request = { method: 'POST', path: '/messages', body: {}, __kassisPrincipal: caller };
  await dispatch(request, response);
  grant = true;
  await dispatch(request, response);
  await dispatch({ ...request, __kassisPrincipal: { kind: 'service', userId: null } }, response);
  assert.deepEqual(statuses, [403, 422, 403]);
  assert.equal(checks, 2);
  assert.equal(memory.messages.length, 0);
});
