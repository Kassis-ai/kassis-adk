/**
 * Typechecked by addonSdkTypes.test.ts. Each @ts-expect-error line is a contract violation the
 * SDK types must reject at compile time; the other lines must compile.
 */
import {
  callerOnlyCapability,
  defineChangeBatch,
  defineChangeOperation,
  viewerScopedAnalytics,
  type AddonCaller,
  type AddonContext,
  type AddonDeclarations,
  type AddonManifestV2,
  type AddonPrincipal,
  type ChangeBatch,
  type ChangeBatchResult,
  type ChangeOperationContribution,
  type ChangePreview,
  type ChangeRequest,
  type IndexTextContribution,
  type OutcomeCountsContribution,
} from '@kassis/addon-sdk';

interface OwnershipCapability {
  owners(entityId: string): Promise<string[]>;
}

type Declarations = Omit<AddonDeclarations, 'consumes'> & {
  readonly consumes: { 'acme.ownership': OwnershipCapability };
};

const counts: OutcomeCountsContribution = {
  resourceType: 'acme:alert',
  outcomes: [{ code: 'closed', labelKey: 'acme.outcome.closed' }],
  count: async (_caller: AddonCaller, query) => ({
    total: 0,
    groups: [],
    truncated: query.limit < 1,
  }),
};

const indexText: IndexTextContribution = {
  resourceType: 'acme:alert',
  read: async (_principal: AddonPrincipal, ids) =>
    ids.map((id) => ({
      record: { resourceType: 'acme:alert', id },
      status: 'open',
      createdAt: null,
      updatedAt: '2026-12-01T00:00:00.000Z',
      contentHash: 'sha256-00',
      passages: [{ key: 'body', text: 'text' }],
    })),
  listChanged: async () => ({ ids: [], nextCursor: null }),
};

const preview = async (_caller: AddonCaller, request: ChangeRequest): Promise<ChangePreview> => ({
  status: 'ready',
  change: request,
  summary: { key: 'acme.changes.alert.close.summary' },
  changes: [{ field: 'status', labelKey: 'acme.fields.status', from: 'open', to: 'closed' }],
  consequences: [],
  approval: 'none',
  targetVersion: null,
});

const closeAlert = defineChangeOperation({
  key: 'acme.alert.close',
  resourceType: 'acme:alert',
  kind: 'update',
  labelKey: 'acme.changes.alert.close',
  input: { type: 'object' },
  preview,
  apply: async () => ({ status: 'applied', record: null }),
});

const alertBatch = defineChangeBatch({
  key: 'acme.alert',
  applyAll: async (_caller: AddonCaller, batch): Promise<ChangeBatchResult> => ({
    committed: false,
    results: batch.changes.map(({ ref }) => ({
      ref,
      result: { status: 'skipped', reason: 'rolled_back' },
    })),
  }),
});

/** The batch form is optional, and `preview` may read the changes drafted before it. */
export const batched: ChangeOperationContribution = {
  ...closeAlert,
  preview: async (caller, request, context) =>
    preview(caller, { ...request, args: { ...request.args, after: context?.earlier.length ?? 0 } }),
  batch: alertBatch,
};

// @ts-expect-error a batch form cannot exist without applyAll
export const noApplyAll: ChangeBatch = { key: 'acme.alert' };

// @ts-expect-error an operation cannot be registered without a preview
export const noPreview: ChangeOperationContribution = {
  key: 'acme.alert.close',
  resourceType: 'acme:alert',
  kind: 'update',
  labelKey: 'acme.changes.alert.close',
  input: { type: 'object' },
  apply: async () => ({ status: 'applied', record: null }),
};

// @ts-expect-error defineChangeOperation needs the apply step too
defineChangeOperation({
  key: 'acme.alert.close',
  resourceType: 'acme:alert',
  kind: 'update',
  labelKey: 'acme.changes.alert.close',
  input: { type: 'object' },
  preview,
});

export const badKind: ChangeOperationContribution = {
  ...closeAlert,
  // @ts-expect-error kind is create, update or delete
  kind: 'archive',
};

export const badCounts: OutcomeCountsContribution = {
  ...counts,
  // @ts-expect-error the caller comes first: a handler that takes only the query does not fit
  count: async (query: { limit: number }) => ({ total: query.limit, groups: [], truncated: false }),
};

/** The new registration points are optional on the interface: an older host has none. */
export function register(ctx: AddonContext<Declarations>, user: AddonPrincipal): void {
  ctx.extend.registerOutcomeCounts?.(counts);
  ctx.extend.registerIndexText?.(indexText);
  ctx.extend.registerChangeOperation?.(closeAlert);

  // @ts-expect-error a host of host API 1 may not offer the point: the call must be guarded
  ctx.extend.registerChangeOperation(closeAlert);

  ctx.extend.registerAnalyticsContributor({
    contributor: viewerScopedAnalytics({
      contributorId: 'acme',
      datasets: [{ datasetId: 'acme.alerts', grain: 'alert_id' }],
      pull: async (viewer: AddonCaller) => [{ viewer: viewer.principal.userId }],
    }),
  });

  ctx.capabilities.provide(
    callerOnlyCapability<OwnershipCapability>({
      capabilityId: 'acme.ownership',
      version: '1.0.0',
      forCaller: (caller, consumer) => ({
        owners: async (entityId) => [entityId, consumer.addonId, String(caller.principal.userId)],
      }),
    })
  );

  const ownership = ctx.capabilities.consumeFor?.(user, 'acme.ownership') ?? null;
  void ownership?.owners('e1');

  // @ts-expect-error consumeFor needs the principal first
  ctx.capabilities.consumeFor?.('acme.ownership');

  // @ts-expect-error only a capability declared as consumed can be asked for
  ctx.capabilities.consumeFor?.(user, 'acme.unknown');
}

export const sealedOptOut: AddonManifestV2['resourceTypes'] = [
  { type: 'acme:alert', label: 'Alert', abilities: {}, sensitivity: 'standard', searchIndex: 'copy', aiText: true },
  { type: 'acme:ledger', label: 'Ledger', abilities: {}, sensitivity: 'standard', searchIndex: 'inPlace' },
  // @ts-expect-error searchIndex is copy, inPlace or none
  { type: 'acme:other', label: 'Other', abilities: {}, sensitivity: 'standard', searchIndex: 'all' },
];
