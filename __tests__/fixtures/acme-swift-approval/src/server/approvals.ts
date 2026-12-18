import type {
  AddonContext,
  AddonPrincipal,
  ApprovalApplierContext,
  JsonObject,
  RecordTypeDefinition,
} from '@kassis/addon-sdk';
import { defineRecordType } from '@kassis/addon-sdk';
import { applyDecision } from './messages/decide.js';
import { messageCanAccess, messageOnDelete } from './messages/access.js';
import { getMessage } from './messages/repository.js';
import type { SwiftMessage } from './messages/types.js';

const SUBJECT = 'acme-swift-approval.message';
const RESOURCE = 'acme:swift-message';

type RecordArg = string | { readonly id?: string };

function publicFields(message: SwiftMessage): JsonObject {
  return {
    messageType: message.messageType,
    reference: message.reference,
    senderBic: message.senderBic,
    receiverBic: message.receiverBic,
    valueDate: message.valueDate,
    currency: message.currency,
    amount: message.amount,
    highValue: message.highValue,
    status: message.status,
    submittedBy: message.submittedBy,
  };
}

export function createMessageRecordType(ctx: AddonContext): RecordTypeDefinition {
  return defineRecordType({
    type: RESOURCE,
    sensitivity: 'confidential',
    auditSubject: { subjectType: SUBJECT, aliases: ['swift-message'] },
    canAccess: async (principal: AddonPrincipal, recordOrId: RecordArg): Promise<boolean> => {
      const allowed = await messageCanAccess(ctx, principal, recordOrId);
      return allowed;
    },
    onDelete: async (principal: AddonPrincipal, recordOrId: RecordArg): Promise<void> => {
      await messageOnDelete(ctx, principal, recordOrId);
    },
  });
}

type Tier2RecordHost = AddonContext['extend'] & {
  registerRecordAccess(input: {
    resourceType: string;
    canAccess: (principal: AddonPrincipal, recordOrId: RecordArg) => Promise<boolean>;
  }): { dispose(): Promise<void> };
};

export async function registerApprovals(ctx: AddonContext): Promise<void> {
  const recordType = createMessageRecordType(ctx);
  const extend = ctx.extend as Tier2RecordHost;
  extend.registerAuditSubject({
    subjectType: SUBJECT,
    aliases: ['swift-message'],
  });
  extend.registerRecordAccess({
    resourceType: RESOURCE,
    canAccess: (principal, recordOrId) => messageCanAccess(ctx, principal, recordOrId),
  });
  extend.registerDeletable({
    descriptor: {
      family: RESOURCE,
      tableName: 'swift_messages',
      prismaModel: 'swift_messages',
      idCast: 'string',
      flagMode: 'status',
      statusDeletedValue: 'EXPIRED',
      eventDomain: 'SWIFT_MESSAGE',
      permissionNamespace: 'acme-swift-approval',
      retentionFamily: 'swift_message',
    },
    onDelete: recordType.onDelete,
  } as Parameters<AddonContext['extend']['registerDeletable']>[0]);
  extend.registerApprovable({
    subjectType: SUBJECT,
    labelKey: 'acme-swift-approval.message',
    actions: [{ key: 'release', labelKey: 'acme-swift-approval.release', gate: 'hold_action' }],
    fields: [{ key: 'highValue', labelKey: 'acme-swift-approval.highValue', type: 'boolean' }],
    permissions: {
      view: ['acme-swift-approval.view'],
      decide: ['acme-swift-approval.approve'],
      configure: ['acme-swift-approval.admin'],
    },
    load: async (subjectId: string): Promise<JsonObject | null> => {
      const message = await getMessage(ctx, subjectId);
      return message ? publicFields(message) : null;
    },
    resolveMakers: async (subject: JsonObject): Promise<number[]> => {
      const submitted = subject.submittedBy;
      const id = typeof submitted === 'string' ? Number(submitted) : Number.NaN;
      return Number.isInteger(id) ? [id] : [];
    },
    onApproved: async (applyCtx: ApprovalApplierContext): Promise<void> => {
      await applyDecision(ctx, applyCtx.principal, applyCtx, 'APPROVED');
    },
    onRejected: async (applyCtx: ApprovalApplierContext): Promise<void> => {
      await applyDecision(ctx, applyCtx.principal, applyCtx, 'REJECTED');
    },
  });
  await ctx.core.approvals.registerApplier(SUBJECT, async (applyCtx) => {
    await applyDecision(ctx, applyCtx.principal, applyCtx, 'APPROVED');
  });
}
