/**
 * Approval registration an addon gives the engine.
 * The host fills `ownerAddon` from the caller. `describe` is optional.
 */
import type { JsonObject } from '../json.js';
import type { ApprovalApplierContext } from '../context/coreFacades.js';

export type ApprovalGateKind = 'hold_change' | 'hold_action';

export type ApprovableAction = {
  key: string;
  labelKey: string;
  gate: ApprovalGateKind;
};

export type ApprovableField = {
  key: string;
  labelKey: string;
  type: 'number' | 'string' | 'boolean' | 'enum';
  allowedValues?: string[];
};

/** An i18n key and its parameters. The key is never a finished sentence. */
export type ApprovalSummaryText = {
  readonly key: string;
  readonly params?: Readonly<Record<string, string | number>>;
};

export type ApprovalSummaryLink =
  | { readonly resourceType: string; readonly id: string }
  | { readonly href: string };

export type ApprovalSummaryFact = {
  readonly labelKey: string;
  readonly value: string;
  readonly tone?: 'neutral' | 'warn' | 'danger';
};

export type ApprovalSummaryChange = {
  readonly labelKey: string;
  readonly from?: string;
  readonly to: string;
};

/**
 * What the approver reads on the request. `title.key`, `subtitle.key`, and each
 * `labelKey` are i18n keys.
 */
export type ApprovalSummary = {
  readonly title: ApprovalSummaryText;
  readonly subtitle?: ApprovalSummaryText;
  readonly link?: ApprovalSummaryLink;
  readonly facts: readonly ApprovalSummaryFact[];
  readonly change?: readonly ApprovalSummaryChange[];
};

/** Builds the summary stored with the request. The engine awaits either return. */
export type ApprovalDescribe = (
  subject: JsonObject,
  proposedChange: JsonObject | null,
  action: string
) => ApprovalSummary | Promise<ApprovalSummary>;

/**
 * Record type registered with the approval engine.
 * `describe` may be omitted. The registration still succeeds.
 * Outcome hooks receive `ApprovalApplierContext`, including `principal`.
 */
export type ApprovableDefinition = {
  subjectType: string;
  labelKey: string;
  actions: ApprovableAction[];
  fields: ApprovableField[];
  permissions: { view: string[]; decide: string[]; configure: string[] };
  load: (subjectId: string) => Promise<JsonObject | null>;
  resolveMakers: (subject: JsonObject) => Promise<number[]>;
  extraIndependenceRules?: Array<
    (subject: JsonObject, candidateUserId: number) => Promise<boolean>
  >;
  describe?: ApprovalDescribe;
  onApproved: (ctx: ApprovalApplierContext) => Promise<void>;
  onRejected: (ctx: ApprovalApplierContext) => Promise<void>;
  onCancelled?: (ctx: ApprovalApplierContext) => Promise<void>;
};

/** Same shape as `ApprovableDefinition`. `ctx.extend.registerApprovable` takes this name. */
export type ApprovableContribution = ApprovableDefinition;

/** Host-specific: condition fields for a record type another addon or core owns. */
export type ApprovableFieldsContribution = {
  subjectType: string;
  fields: ApprovableField[];
  resolve: (subject: JsonObject) => Promise<JsonObject>;
};
