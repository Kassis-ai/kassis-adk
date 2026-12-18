/**
 * The reference addon's outcome hooks must use the approver principal on the applier context.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { AddonContext, AddonPrincipal, ApprovalApplierContext, ApprovableDefinition } from '@kassis/addon-sdk';
import { createTestContext, type TestAddonContext } from '@kassis/addon-testkit';
import { registerApprovals } from '../../../fixtures/acme-swift-approval/src/server/approvals.ts';
import { ingestMessage } from '../../../fixtures/acme-swift-approval/src/server/messages/ingest.ts';
import { createMemoryData } from '../../../fixtures/acme-swift-approval/test/memoryData.ts';

const addonRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../fixtures/acme-swift-approval'
);

const MESSAGE = {
  messageType: 'MT103',
  senderBic: 'ACMECHZZXXX',
  receiverBic: 'BETADEZZXXX',
  valueDate: '2026-10-30',
  currency: 'CHF',
  amount: '12500.00',
  orderingCustomer: 'Lab Customer AG',
  beneficiary: 'Lab Supplier GmbH',
  remittanceInfo: 'Invoice 4711',
  rawText: '{1:F01ACMECHZZAXXX0000000000}',
};

function user(userId: number): AddonPrincipal {
  return { kind: 'user', userId, email: `user-${userId}@example.com` } as AddonPrincipal;
}

function context(): TestAddonContext {
  const ctx = createTestContext({
    addonId: 'acme-swift-approval',
    manifestPath: path.join(addonRoot, 'manifest.json'),
  });
  ctx.data = createMemoryData() as unknown as AddonContext['data'];
  ctx.core.approvals.guard = (async () => ({ status: 'held', requestId: 'req-1' })) as AddonContext['core']['approvals']['guard'];
  return ctx;
}

function definitionOf(ctx: TestAddonContext): ApprovableDefinition {
  const call = ctx.recorded.extend.find((entry) => entry.method === 'registerApprovable');
  const input = call?.input;
  if (!input || typeof input !== 'object' || !('onApproved' in input) || !('onRejected' in input)) {
    throw new Error('registerApprovable did not receive the outcome hooks');
  }
  return input as ApprovableDefinition;
}

function applyContext(subjectId: string, principal: AddonPrincipal, decidedByUserId: number): ApprovalApplierContext {
  return {
    subjectType: 'acme-swift-approval.message',
    subjectId,
    action: 'release',
    requestId: 'req-1',
    proposedChange: null,
    decidedBy: { userId: decidedByUserId, email: 'other@example.com' },
    comment: 'Reviewed',
    principal,
  };
}

describe('acme-swift-approval outcome hooks', () => {
  it('records the approver principal from onApproved and onRejected', async () => {
    const ctx = context();
    const host = ctx as unknown as AddonContext;
    await registerApprovals(host);
    const definition = definitionOf(ctx);
    const maker = user(4);
    const approved = await ingestMessage(host, maker, { ...MESSAGE, reference: 'ACMEHOOK0001' });
    const rejected = await ingestMessage(host, maker, { ...MESSAGE, reference: 'ACMEHOOK0002' });
    expect(approved.status).toBe(202);
    expect(rejected.status).toBe(202);
    if (approved.status !== 202 || rejected.status !== 202) return;

    const approver = user(9);
    const denier = user(11);
    await definition.onApproved(applyContext(approved.body.messageId, approver, 3));
    await definition.onRejected(applyContext(rejected.body.messageId, denier, 2));

    const approvedAudit = ctx.recorded.audit.find(
      (entry) => entry.action === 'acme-swift-approval.message.approved'
    );
    const rejectedAudit = ctx.recorded.audit.find(
      (entry) => entry.action === 'acme-swift-approval.message.rejected'
    );
    expect(approvedAudit?.principal).toBe(approver);
    expect(approvedAudit?.principal.userId).toBe(9);
    expect(rejectedAudit?.principal).toBe(denier);
    expect(rejectedAudit?.principal.userId).toBe(11);
  });
});
