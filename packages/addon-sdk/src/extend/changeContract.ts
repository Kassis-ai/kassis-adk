/**
 * A change an addon offers as a draft. The addon supplies two steps per operation:
 * `preview` (reads, changes nothing) and `apply` (writes the confirmed change). The host owns
 * the proposal store, its hash and expiry, the scope checker, and the user's confirmation.
 * `apply` runs only for a change the user confirmed from a stored preview. Several changes
 * to one record are applied together through the optional `batch` (see changeBatch.ts).
 *
 * This is not a Loupe action and does not reuse one.
 */
import { createKadkIssue } from '../codes/kadkCodes.js';
import { AddonContractError, type AddonCaller } from '../context/addonCaller.js';
import type { JsonObject, JsonSchema } from '../json.js';
import { changeLocalRefsIn, type ChangeBatch, type ChangePreviewContext } from './changeBatch.js';
import type { RecordRef } from './searchContract.js';

export const CHANGE_KINDS = ['create', 'update', 'delete'] as const;

export type ChangeKind = (typeof CHANGE_KINDS)[number];

/** An i18n key and its parameters. The key is never a finished sentence. */
export type ChangeText = {
  readonly key: string;
  readonly params?: Readonly<Record<string, string | number>>;
};

/** One typed operation. The host checks `args` against the operation's `input` schema first. */
export type ChangeRequest = {
  /** A key from the manifest `changes.operations`. */
  readonly operation: string;
  /** Null for a create that is not inside another record. In a batch, the containing record. */
  readonly target: RecordRef | null;
  readonly args: JsonObject;
};

export type ChangeFieldChange = {
  readonly field: string;
  readonly labelKey: string;
  /** Null when the field had no value. */
  readonly from: string | null;
  /** Null when the change clears the field. */
  readonly to: string | null;
};

/** Something else the change does, for example the links a deleted node takes with it. */
export type ChangeConsequence = {
  readonly code: string;
  readonly text: ChangeText;
  readonly records?: readonly RecordRef[];
  readonly tone?: 'neutral' | 'warn' | 'danger';
};

export type ChangeRefusalReason = 'forbidden' | 'not_found' | 'invalid' | 'conflict';

export type ChangePreview =
  | {
      readonly status: 'ready';
      /** The change as `apply` will receive it: resolved ids and normalised values. */
      readonly change: ChangeRequest;
      readonly summary: ChangeText;
      /** Old and new value of every field the change touches. */
      readonly changes: readonly ChangeFieldChange[];
      readonly consequences: readonly ChangeConsequence[];
      /** `held`: the caller's approval rules hold this change, and `apply` sends it for approval. */
      readonly approval: 'none' | 'held';
      /**
       * Version of the target the preview read. Null for a create that is not inside another
       * record. In a batch, the version of the containing record.
       */
      readonly targetVersion: string | null;
    }
  | {
      readonly status: 'refused';
      readonly reason: ChangeRefusalReason;
      readonly text?: ChangeText;
    };

/** What the host passes to `apply`: the previewed change, unchanged, after the user confirmed it. */
export type ConfirmedChange = {
  readonly change: ChangeRequest;
  readonly targetVersion: string | null;
  /**
   * Unique per confirmed operation. A second `apply` with the same id writes nothing and
   * reports the present state: `sent_for_approval` with the same `requestId` while the approval
   * waits, `skipped` with `already_applied` once the change is applied, and `failed` when the
   * approval was declined. It never says applied while something waits.
   */
  readonly confirmationId: string;
};

export type ChangeApplyResult =
  | { readonly status: 'applied'; readonly record: RecordRef | null }
  /** Held by the caller's approval rules. Never reported as applied. */
  | { readonly status: 'sent_for_approval'; readonly requestId: string }
  | { readonly status: 'skipped'; readonly reason: 'already_applied' | 'no_change' }
  | {
      readonly status: 'failed';
      readonly reason: ChangeRefusalReason | 'error';
      readonly text?: ChangeText;
    };

/**
 * One operation an addon can propose. `preview` and `apply` are both required: an operation
 * without a preview cannot be registered (KADK-228).
 */
export type ChangeOperationContribution = {
  /** In the manifest `changes.operations`, and not in `changes.never`. */
  readonly key: string;
  /** One of the addon's manifest `resourceTypes`. */
  readonly resourceType: string;
  readonly kind: ChangeKind;
  readonly labelKey: string;
  /** JSON Schema of `args`. The host refuses a request that does not match it. */
  readonly input: JsonSchema;
  /** For an update: the only fields a request may name. */
  readonly fields?: readonly string[];
  /**
   * Reads only. Checks the caller's access itself and changes nothing. A `ready` answer
   * carries the operation and the target that were asked for, never another one. `context`
   * is given when the change is one of several in a proposal.
   */
  readonly preview: (
    caller: AddonCaller,
    request: ChangeRequest,
    context?: ChangePreviewContext
  ) => Promise<ChangePreview>;
  /**
   * Rechecks the caller's access and the target version itself, then writes in one
   * transaction. Reports `conflict` when the target moved since the preview.
   */
  readonly apply: (caller: AddonCaller, confirmed: ConfirmedChange) => Promise<ChangeApplyResult>;
  /**
   * Optional. Operations that carry the same batch are applied together, all or none. Without
   * it a host applies each change on its own and tells the user they are not applied together.
   */
  readonly batch?: ChangeBatch;
};

function missingStep(definition: Readonly<Record<string, unknown>>): string | null {
  if (typeof definition['preview'] !== 'function') return 'preview';
  if (typeof definition['apply'] !== 'function') return 'apply';
  const batch = definition['batch'];
  if (batch === undefined) return null;
  const shaped = batch !== null && typeof batch === 'object';
  const fields = shaped ? (batch as Readonly<Record<string, unknown>>) : {};
  return typeof fields['key'] === 'string' && typeof fields['applyAll'] === 'function'
    ? null
    : 'batch applyAll';
}

/**
 * Returns the operation unchanged. Throws KADK-228 when `preview` or `apply` is not a
 * function, so JavaScript that skipped the types still cannot offer a change without a preview.
 * The same for a `batch` without `applyAll`.
 */
export function defineChangeOperation<const T extends ChangeOperationContribution>(
  operation: T
): T {
  const missing = missingStep(operation);
  if (missing) {
    const value = typeof operation.key === 'string' ? operation.key : '';
    throw new AddonContractError(createKadkIssue('KADK-228', 'changes', { value, missing }));
  }
  return operation;
}

export type ChangePreviewMismatch = 'operation' | 'target' | 'refs' | 'field';

function sameTarget(asked: RecordRef | null, answered: RecordRef | null): boolean {
  const left = asked ?? null;
  const right = answered ?? null;
  if (left === null || right === null) return left === right;
  return left.resourceType === right.resourceType && left.id === right.id;
}

/**
 * How a `ready` preview differs from what was asked. Empty: it answers the request. A host
 * refuses a preview with a mismatch (KADK-623) before it stores or shows anything, and checks
 * `change.args` against `input` itself.
 */
export function changePreviewMismatches(
  operation: Pick<ChangeOperationContribution, 'key' | 'fields'>,
  request: ChangeRequest,
  preview: ChangePreview
): ChangePreviewMismatch[] {
  if (preview.status !== 'ready') return [];
  const { change } = preview;
  const asked = changeLocalRefsIn(request.args).sort();
  const answered = changeLocalRefsIn(change.args).sort();
  const allowed = operation.fields;
  return [
    ...(change.operation === request.operation && change.operation === operation.key
      ? []
      : (['operation'] as const)),
    ...(sameTarget(change.target, request.target) ? [] : (['target'] as const)),
    ...(asked.join('\n') === answered.join('\n') ? [] : (['refs'] as const)),
    ...(allowed && Array.isArray(preview.changes) && preview.changes.some((row) => !allowed.includes(row.field))
      ? (['field'] as const)
      : []),
  ];
}

/**
 * What the user is shown and confirms, and so what a host hashes: the operation, the old and
 * new values, the consequences, the approval note and the target version. Null for a refusal.
 */
export function previewContentToConfirm(
  preview: ChangePreview
): Omit<Extract<ChangePreview, { status: 'ready' }>, 'status'> | null {
  if (preview.status !== 'ready') return null;
  const { change, summary, changes, consequences, approval, targetVersion } = preview;
  return { change, summary, changes, consequences, approval, targetVersion };
}

/** One confirmed change of a batch as the person saw it: its local name and its content. */
export type BatchContentToConfirm = readonly {
  readonly ref: string;
  readonly content: NonNullable<ReturnType<typeof previewContentToConfirm>>;
}[];

/**
 * What a host hashes for several changes confirmed together: the selected changes in order,
 * each with its local name. The order and the names are part of what was confirmed, because a
 * local reference means the change that carries that name. Null when a preview is not ready.
 */
export function batchContentToConfirm(
  changes: readonly { readonly ref: string; readonly preview: ChangePreview }[]
): BatchContentToConfirm | null {
  const rows = changes.map(({ ref, preview }) => ({ ref, content: previewContentToConfirm(preview) }));
  return rows.every((row): row is BatchContentToConfirm[number] => row.content !== null) ? rows : null;
}
