/**
 * Several confirmed changes to one record, applied together. One `applyAll` call takes the
 * caller and the ordered changes of one proposal for one target and one target version, and
 * writes all of them or none, in one transaction. A later change can name the record an
 * earlier one creates through a local reference in its `args`. The addon turns that reference
 * into the id its own write made. Nobody else invents ids.
 *
 * Every rule of the single form holds: each change was previewed and confirmed, the caller is
 * a signed-in user, and the addon rechecks access itself. There is no batch across addons.
 */
import { createKadkIssue } from '../codes/kadkCodes.js';
import { AddonContractError, type AddonCaller } from '../context/addonCaller.js';
import type { JsonValue } from '../json.js';
import type { ChangeApplyResult, ChangeKind, ChangeRequest } from './changeContract.js';
import type { RecordRef } from './searchContract.js';

export const CHANGE_LOCAL_REF_KEY = '$changeRef';

/** In `args`: the record that the earlier change with this `ref` creates. */
export type ChangeLocalRef = { readonly $changeRef: string };

/** One change of a proposal. `ref` is the host's name for it inside that proposal. */
export type ProposedChange = { readonly ref: string; readonly change: ChangeRequest };

/** Third argument of `preview` when the change is one of several in a proposal. */
export type ChangePreviewContext = {
  readonly ref: string;
  /** The changes drafted before this one, in order. A local reference names one of them. */
  readonly earlier: readonly ProposedChange[];
};

export type ConfirmedChangeBatch = {
  /** The one record every change is about. Each `change.target` equals it. */
  readonly target: RecordRef;
  /** The one `targetVersion` every preview returned. */
  readonly targetVersion: string | null;
  /** The host's id of the confirmation. Applying it twice writes once. */
  readonly confirmationId: string;
  /** The confirmed changes, in the order they are applied. */
  readonly changes: readonly ProposedChange[];
};

/** `rolled_back`: this change was fine, and another change of the batch stopped the write. */
export type ChangeBatchItemResult =
  | ChangeApplyResult
  | { readonly status: 'skipped'; readonly reason: 'rolled_back' };

export type ChangeBatchResult = {
  /** False: nothing was written. */
  readonly committed: boolean;
  /** One result per change, in the order of the batch. */
  readonly results: readonly { readonly ref: string; readonly result: ChangeBatchItemResult }[];
};

/**
 * The batch form of an addon's operations. Operations of one addon that carry the same batch
 * object are applied together.
 */
export type ChangeBatch = {
  readonly key: string;
  /**
   * Rechecks the caller's access and the target version itself, then writes every change in
   * one transaction, in order, or none of them.
   */
  readonly applyAll: (caller: AddonCaller, batch: ConfirmedChangeBatch) => Promise<ChangeBatchResult>;
};

export type ChangeBatchIssue =
  | 'empty'
  | 'no_target'
  | 'duplicate_ref'
  | 'mixed_target'
  | 'unknown_ref'
  | 'ref_not_create';

export type ChangeBatchResultIssue =
  | 'shape'
  | 'missing_result'
  | 'written_after_rollback'
  | 'rollback_without_failure'
  | 'failure_after_commit'
  | 'applied_on_unapplied';

type Fields = Readonly<Record<string, unknown>>;

function isObject(value: unknown): value is Fields {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function refusal(operation: string, reason: string): AddonContractError {
  return new AddonContractError(createKadkIssue('KADK-624', operation, { operation, reason }));
}

export function isChangeLocalRef(value: unknown): value is ChangeLocalRef {
  if (!isObject(value)) return false;
  const name = value[CHANGE_LOCAL_REF_KEY];
  return Object.keys(value).length === 1 && typeof name === 'string' && name.length > 0;
}

/** Every local reference inside `value`, once each, in the order found. */
export function changeLocalRefsIn(value: unknown): string[] {
  const found = new Set<string>();
  const walk = (item: unknown): void => {
    if (isChangeLocalRef(item)) found.add(item.$changeRef);
    else if (Array.isArray(item)) item.forEach(walk);
    else if (isObject(item)) Object.values(item).forEach(walk);
  };
  walk(value);
  return [...found];
}

/**
 * `value` with each local reference replaced by the id the addon's own write made. Throws
 * KADK-624 for a reference that has no created id.
 */
export function resolveChangeLocalRefs(
  value: JsonValue,
  created: Readonly<Record<string, string>>
): JsonValue {
  if (isChangeLocalRef(value)) {
    const id = Object.hasOwn(created, value.$changeRef) ? created[value.$changeRef] : undefined;
    if (typeof id !== 'string' || id.length === 0) {
      throw refusal('applyAll', `the local reference '${value.$changeRef}' names no created record`);
    }
    return id;
  }
  if (Array.isArray(value)) {
    return value.map((item: JsonValue) => resolveChangeLocalRefs(item, created));
  }
  if (!isObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, item]) =>
      item === undefined ? [] : [[key, resolveChangeLocalRefs(item as JsonValue, created)]]
    )
  );
}

/** Returns the batch unchanged. Throws KADK-228 when it has no key or no `applyAll`. */
export function defineChangeBatch<const T extends ChangeBatch>(batch: T): T {
  const shaped = isObject(batch) && typeof batch.key === 'string' && batch.key.length > 0;
  if (!shaped || typeof batch.applyAll !== 'function') {
    const value = shaped ? batch.key : '';
    throw new AddonContractError(
      createKadkIssue('KADK-228', 'changes', { value, missing: 'applyAll' })
    );
  }
  return batch;
}

function sameRecord(left: unknown, right: unknown): boolean {
  if (!isObject(left) || !isObject(right)) return false;
  return left['resourceType'] === right['resourceType'] && left['id'] === right['id'];
}

/**
 * What stops a list of changes from being one batch. `kinds` maps an operation key to its
 * registered kind: with it, a local reference must name a change that creates a record.
 */
export function changeBatchIssues(
  batch: unknown,
  kinds?: Readonly<Record<string, ChangeKind>>
): ChangeBatchIssue[] {
  const fields = isObject(batch) ? batch : {};
  const list: readonly unknown[] = Array.isArray(fields['changes']) ? fields['changes'] : [];
  const changes = list.filter(
    (item): item is Fields & { ref: string; change: Fields } =>
      isObject(item) && typeof item['ref'] === 'string' && isObject(item['change'])
  );
  if (list.length === 0 || changes.length !== list.length) return ['empty'];
  const target = fields['target'];
  const targeted = isObject(target) && typeof target['id'] === 'string' && target['id'] !== '';
  const issues = new Set<ChangeBatchIssue>(targeted ? [] : ['no_target']);
  const earlier = new Map<string, string>();
  for (const { ref, change } of changes) {
    if (earlier.has(ref)) issues.add('duplicate_ref');
    if (targeted && !sameRecord(change['target'], target)) issues.add('mixed_target');
    for (const name of changeLocalRefsIn(change['args'])) {
      const operation = earlier.get(name);
      if (operation === undefined) issues.add('unknown_ref');
      else if (kinds && kinds[operation] !== 'create') issues.add('ref_not_create');
    }
    earlier.set(ref, String(change['operation']));
  }
  return [...issues];
}

const WRITTEN = new Set(['applied', 'sent_for_approval']);

/** What makes an `applyAll` answer unusable. A host reports such a batch as failed. */
export function changeBatchResultIssues(
  batch: Pick<ConfirmedChangeBatch, 'changes'>,
  result: unknown
): ChangeBatchResultIssue[] {
  if (!isObject(result) || typeof result['committed'] !== 'boolean') return ['shape'];
  const rows: readonly unknown[] = Array.isArray(result['results']) ? result['results'] : [];
  const status = new Map<string, string>();
  const reasons: string[] = [];
  rows.forEach((row, index) => {
    const item = isObject(row) && isObject(row['result']) ? row['result'] : {};
    const ref = isObject(row) && row['ref'] === batch.changes[index]?.ref ? String(row['ref']) : '';
    if (ref && typeof item['status'] === 'string') status.set(ref, item['status']);
    reasons.push(String(item['reason'] ?? ''));
  });
  if (rows.length !== batch.changes.length || status.size !== batch.changes.length) {
    return ['missing_result'];
  }
  const all = [...status.values()];
  const issues: ChangeBatchResultIssue[] = [];
  if (result['committed'] === false) {
    if (all.some((value) => WRITTEN.has(value))) issues.push('written_after_rollback');
    if (!all.includes('failed')) issues.push('rollback_without_failure');
    return issues;
  }
  if (all.includes('failed') || reasons.includes('rolled_back')) issues.push('failure_after_commit');
  const dependsOnUnapplied = batch.changes.some(
    ({ ref, change }) =>
      status.get(ref) === 'applied' &&
      changeLocalRefsIn(change.args).some((name) => status.get(name) !== 'applied')
  );
  return dependsOnUnapplied ? [...issues, 'applied_on_unapplied'] : issues;
}
