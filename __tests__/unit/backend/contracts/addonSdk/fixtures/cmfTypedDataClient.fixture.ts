/**
 * Compile-time type tests for CMF-07 (typed data client & runtime host context)
 * and CMF-08 (approval guard helper alongside unchanged coreFacades ApprovalGuardInput).
 */
import type {
  AddonCapabilityConsumer,
  AddonContext,
  AddonModelDelegate,
  AddonRuntimeHostContext,
  AddonTier1DataClient,
  AddonTypedDataClient,
  ApprovalGuardClientInput,
  ApprovalGuardInput,
  ApprovalHoldNotice,
  ApprovalHoldResult,
} from '@kassis/addon-sdk';
import { createApprovalGuardClient, createApprovalHoldNotice } from '@kassis/addon-sdk';

interface WidgetRow {
  id: string;
  name: string;
  enabled: boolean;
}

interface NarrowWidgetDelegate {
  findMany(args?: { where?: { enabled?: boolean } }): Promise<WidgetRow[]>;
  findFirst(args?: { where?: { id?: string } }): Promise<WidgetRow | null>;
  findUnique(args: { where: { id: string } }): Promise<WidgetRow | null>;
  create(args: { data: { name: string } }): Promise<WidgetRow>;
  createMany(args: { data: Array<{ name: string }> }): Promise<{ count: number }>;
  update(args: { where: { id: string }; data: { name?: string } }): Promise<WidgetRow>;
  updateMany(args: { where?: { enabled?: boolean }; data: { enabled: boolean } }): Promise<{ count: number }>;
  upsert(args: { where: { id: string }; create: { name: string }; update: { name: string } }): Promise<WidgetRow>;
  delete(args: { where: { id: string } }): Promise<WidgetRow>;
  deleteMany(args?: { where?: { enabled?: boolean } }): Promise<{ count: number }>;
  count(args?: { where?: { enabled?: boolean } }): Promise<number>;
  aggregate(args?: object): Promise<{ _count: number }>;
  groupBy(args: { by: string[] }): Promise<Array<{ enabled: boolean; _count: number }>>;
}

declare const narrowDelegate: NarrowWidgetDelegate;
export const checkDelegateAssignable: AddonModelDelegate<WidgetRow> = narrowDelegate;

type WidgetModels = {
  widget: AddonModelDelegate<WidgetRow>;
};

export async function typedDataUsage(db: AddonTypedDataClient<WidgetModels>): Promise<WidgetRow[]> {
  const tier1: AddonTier1DataClient = db;
  void tier1;
  const rows = await db.widget.findMany({ where: { enabled: true } });
  const first: WidgetRow | null = await db.widget.findFirst();
  const unique: WidgetRow | null = await db.widget.findUnique({ where: { id: 'w1' } });
  const created: WidgetRow = await db.widget.create({ data: { name: 'a' } });
  const createdMany: { count: number } = await db.widget.createMany({ data: [] });
  const updated: WidgetRow = await db.widget.update({ where: { id: 'w1' } });
  const updatedMany: { count: number } = await db.widget.updateMany({});
  const upserted: WidgetRow = await db.widget.upsert({});
  const deleted: WidgetRow = await db.widget.delete({});
  const deletedMany: { count: number } = await db.widget.deleteMany({});
  const total: number = await db.widget.count();
  const agg: Record<string, unknown> = await db.widget.aggregate();
  const grouped: Array<Record<string, unknown>> = await db.widget.groupBy();
  void [first, unique, created, createdMany, updated, updatedMany, upserted, deleted, deletedMany, total, agg, grouped];
  await db.$queryRaw`SELECT 1`;
  await db.$executeRaw`UPDATE widget SET enabled = true`;
  return db.$transaction(async (tx) => {
    const inside: WidgetRow[] = await tx.widget.findMany();
    return [...rows, ...inside];
  });
}

type MyCaps = {
  'acme.scorer': { score(id: string): number };
};

export function runtimeContextUsage(
  caps: AddonCapabilityConsumer<MyCaps>,
  fullCtx: AddonContext,
  hostCtx: AddonRuntimeHostContext<MyCaps>
): void {
  const scorer = caps.consume('acme.scorer');
  if (scorer) {
    const value: number = scorer.score('p1');
    void value;
  }
  // @ts-expect-error unknown capability id must be rejected
  caps.consume('acme.missing');
  const asHost: AddonRuntimeHostContext = fullCtx;
  void asHost;
  hostCtx.logger?.info('ok');
  const hostScorer = hostCtx.capabilities?.consume('acme.scorer');
  void hostScorer;
}

export async function approvalGuardTypesUsage(): Promise<void> {
  const facadeInput: ApprovalGuardInput = {
    subjectType: 'case',
    subjectId: 'c-1',
    action: 'close',
    proposedChange: null,
  };
  void facadeInput;

  const client = createApprovalGuardClient<'item', 'approve'>({
    getEngine: () => null,
    createUnavailableError: (message) => new Error(message),
    createBadActorError: (message) => new Error(message),
  });
  const input: ApprovalGuardClientInput<'item', 'approve'> = {
    subjectType: 'item',
    subjectId: 1,
    action: 'approve',
    userId: 2,
  };
  const hold: ApprovalHoldResult<'item', 'approve'> | null = await client.askApproval(input);
  if (hold) {
    const notice: ApprovalHoldNotice<'item', 'approve'> = createApprovalHoldNotice(
      hold.subjectType,
      hold.action,
      hold.approvalRequestId
    );
    void notice;
  }
  // @ts-expect-error invalid subject type for typed client
  await client.askApproval({ subjectType: 'other', subjectId: 1, action: 'approve', userId: 2 });
}
