/**
 * Typechecked by addonSdkTypes.test.ts. Each @ts-expect-error line is a contract violation the
 * SDK types must reject at compile time; the other lines must compile.
 */
import type {
  AddonContext,
  AddonPrincipal,
  ApprovalApplierContext,
  ApprovalSummary,
  ApprovableDefinition,
  JsonObject,
} from '@kassis/addon-sdk';

const summary: ApprovalSummary = {
  title: { key: 'approvals.summary.review.complete', params: { name: 'Ada' } },
  subtitle: { key: 'approvals.summary.review.party' },
  facts: [{ labelKey: 'approvals.fields.decision', value: 'ESCALATED', tone: 'warn' }],
  change: [{ labelKey: 'approvals.fields.decision', from: 'CLEAR', to: 'ESCALATED' }],
  link: { resourceType: 'party', id: 'party-1' },
};

function base(): Omit<ApprovableDefinition, 'describe' | 'onApproved' | 'onRejected'> {
  return {
    subjectType: 'periodic_review',
    labelKey: 'approvals.subjects.periodic_review',
    actions: [{ key: 'complete', labelKey: 'approvals.actions.complete', gate: 'hold_action' }],
    fields: [],
    permissions: { view: ['aml.view'], decide: ['aml.decide'], configure: ['aml.admin'] },
    load: async (_subjectId: string): Promise<JsonObject | null> => ({ id: 'party-1' }),
    resolveMakers: async (_subject: JsonObject): Promise<number[]> => [4],
  };
}

/** An addon with no describe still typechecks. */
export function registerWithoutDescribe(extend: AddonContext['extend']): void {
  extend.registerApprovable({
    ...base(),
    onApproved: async (_ctx: ApprovalApplierContext): Promise<void> => undefined,
    onRejected: async (_ctx: ApprovalApplierContext): Promise<void> => undefined,
  });
}

/** describe returns the summary the approver reads. The applier reads ctx.principal. */
export function registerWithDescribe(extend: AddonContext['extend']): void {
  const definition: ApprovableDefinition = {
    ...base(),
    describe: async (
      _subject: JsonObject,
      _proposedChange: JsonObject | null,
      _action: string
    ): Promise<ApprovalSummary> => summary,
    onApproved: async (applyCtx: ApprovalApplierContext): Promise<void> => {
      const approver: AddonPrincipal = applyCtx.principal;
      void approver.userId;
    },
    onRejected: async (_ctx: ApprovalApplierContext): Promise<void> => undefined,
  };
  extend.registerApprovable(definition);
}

export function approverPrincipal(applyCtx: ApprovalApplierContext): AddonPrincipal {
  return applyCtx.principal;
}

export function rejectLegacyFlag(applyCtx: ApprovalApplierContext): void {
  // @ts-expect-error the applier context has no legacy apply flag
  void applyCtx.fromEngine;
}

export function rejectLegacyRegistration(extend: AddonContext['extend']): void {
  extend.registerApprovable({
    subjectType: 'periodic_review',
    labelKey: 'approvals.subjects.periodic_review',
    actions: [],
    fields: [],
    permissions: { view: [], decide: [], configure: [] },
    load: async () => null,
    resolveMakers: async () => [],
    onApproved: async () => undefined,
    onRejected: async () => undefined,
    // @ts-expect-error registration has no legacy apply flag
    fromEngine: true,
  });
}

export async function rejectCutoverGate(ctx: AddonContext): Promise<void> {
  // @ts-expect-error the approvals facade has no cutover gate
  await ctx.core.approvals.isEnforced('periodic_review');
}
