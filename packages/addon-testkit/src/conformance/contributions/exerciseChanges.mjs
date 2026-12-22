/**
 * Offline checks of a change operation and of its batch form. `preview` runs as a user.
 * `apply` and `applyAll` are called without a caller and with a service caller, and must
 * refuse. `applyAll` runs as a user only when the test asks for it, because it writes: see
 * exerciseBatchApply.mjs for what is then proved.
 */
import { changeBatchIssues, changePreviewMismatches } from '@kassis/addon-sdk';

import { batchApplySetupIssues, exerciseBatchApply } from './exerciseBatchApply.mjs';
import { callerIssues, isI18nKey, isRecord, isText, testCaller } from './exerciseShared.mjs';

const KINDS = new Set(['create', 'update', 'delete']);
const PREVIEW_REFUSALS = new Set(['forbidden', 'not_found', 'invalid', 'conflict']);
const MISMATCH = {
  operation: 'preview.change.operation must be the operation that was asked for',
  target: 'preview.change.target must be the target that was asked for',
  refs: 'preview.change.args must keep the local references that were asked for',
  field: 'each change must name a field listed in fields',
};
const NOT_CHECKED = 'preview refused the caller, so its answer was not checked: pass a caller who may make the change';

/** @param {unknown} definition */
export function changeOperationIssues(definition) {
  if (!isRecord(definition)) return ['operation is required'];
  const batch = definition.batch;
  const batchOk = batch === undefined || (isRecord(batch) && isText(batch.key) && typeof batch.applyAll === 'function');
  return [
    ...(isText(definition.key) ? [] : ['key is required']),
    ...(isText(definition.resourceType) ? [] : ['resourceType is required']),
    ...(KINDS.has(String(definition.kind)) ? [] : ['kind must be create, update or delete']),
    ...(isI18nKey(definition.labelKey) ? [] : ['labelKey must be an i18n key']),
    ...(isRecord(definition.input) ? [] : ['input must be a JSON Schema']),
    ...(typeof definition.preview === 'function' ? [] : ['preview must be a function']),
    ...(typeof definition.apply === 'function' ? [] : ['apply must be a function']),
    ...(batchOk ? [] : ['batch must have a key and applyAll']),
  ];
}

/** @param {unknown} preview */
export function changePreviewIssues(preview) {
  if (!isRecord(preview)) return ['preview is required'];
  if (preview.status === 'refused') {
    return PREVIEW_REFUSALS.has(String(preview.reason)) ? [] : ['refused preview needs a known reason'];
  }
  if (preview.status !== 'ready') return ['preview.status must be ready or refused'];
  const change = isRecord(preview.change) ? preview.change : {};
  const changes = Array.isArray(preview.changes) ? preview.changes : null;
  return [
    ...(isText(change.operation) && isRecord(change.args) ? [] : ['preview.change must be the typed operation']),
    ...(isRecord(preview.summary) && isI18nKey(preview.summary.key) ? [] : ['summary.key must be an i18n key']),
    ...(changes ? [] : ['changes must be a list']),
    ...((changes ?? []).every((row) => isRecord(row) && isText(row.field) && isI18nKey(row.labelKey) && 'from' in row && 'to' in row)
      ? []
      : ['each change needs field, labelKey, from and to']),
    ...(Array.isArray(preview.consequences) ? [] : ['consequences must be a list']),
    ...(preview.approval === 'none' || preview.approval === 'held' ? [] : ['approval must be none or held']),
    ...(preview.targetVersion === null || typeof preview.targetVersion === 'string' ? [] : ['targetVersion must be a string or null']),
  ];
}

/**
 * The shape of a preview and whether it answers what was asked. A preview that names another
 * operation, another target or a field outside `fields` would be the one stored and applied.
 * @param {Record<string, unknown>} definition
 * @param {{ operation: string, target: object | null, args: object }} request
 * @param {unknown} preview
 */
export function previewAnswerIssues(definition, request, preview) {
  const shape = changePreviewIssues(preview);
  if (shape.length > 0) return shape;
  if (preview.status !== 'ready') return [NOT_CHECKED];
  return [
    ...changePreviewMismatches(definition, request, preview).map((part) => MISMATCH[part]),
    ...(definition.kind === 'update' && preview.changes.length === 0 ? ['an update preview must show at least one old and new value'] : []),
  ];
}

/**
 * Runs `preview` only. `apply` is called without a caller and with a service caller, never
 * with a user, so nothing is written.
 * @param {object} definition
 * @param {{ target?: object | null, args?: object, caller?: object }} [input]
 */
export async function exerciseChangeOperation(definition, input = {}) {
  const issues = changeOperationIssues(definition);
  if (issues.length > 0) return { ok: false, issues, preview: null };
  const request = { operation: definition.key, target: input.target ?? null, args: input.args ?? {} };
  const confirmed = { change: request, targetVersion: null, confirmationId: 'testkit-not-confirmed' };
  issues.push(...(await callerIssues((caller) => definition.preview(caller, request), 'preview')));
  issues.push(...(await callerIssues((caller) => definition.apply(caller, confirmed), 'apply')));
  const preview = await definition.preview(input.caller ?? testCaller(), request);
  issues.push(...previewAnswerIssues(definition, request, preview));
  return { ok: issues.length === 0, issues, preview };
}

/**
 * @param {unknown[]} operations
 * @param {Record<string, unknown>} input
 */
function batchSetupIssues(operations, input) {
  const batch = isRecord(operations[0]) ? operations[0].batch : undefined;
  const target = input.target;
  return [
    ...operations.flatMap((item) => changeOperationIssues(item).map((issue) => `${isRecord(item) && isText(item.key) ? item.key : 'operation'}: ${issue}`)),
    ...(operations.length > 0 ? [] : ['operations are required']),
    ...(isRecord(batch) ? [] : ['each operation must carry a batch']),
    ...(operations.every((item) => isRecord(item) && item.batch === batch) ? [] : ['every operation must carry the same batch object']),
    ...(isRecord(target) && isText(target.resourceType) && isText(target.id) ? [] : ['target is required']),
    ...(Array.isArray(input.changes) && input.changes.length > 0 ? [] : ['changes are required']),
    ...batchApplySetupIssues(input),
  ];
}

/**
 * Checks the batch form of operations of one addon. Each change is previewed in order as
 * `caller`, with the earlier previewed changes as context. Every preview must be ready, answer
 * what was asked and return one target version. `applyAll` gets the previewed changes, as a
 * host sends them. With `apply: true` the batch is then applied: that writes, so point it at
 * test data and give `snapshot` and `shows`.
 * @param {object[]} operations definitions that carry the same `batch`
 * @param {{ target: { resourceType: string, id: string }, changes: { operation: string, args?: object, ref?: string }[], caller?: object, apply?: boolean, snapshot?: () => unknown, shows?: (ref: string, state: unknown) => unknown, outsider?: object, skipOutsider?: string }} input
 */
export async function exerciseChangeBatch(operations, input) {
  const list = Array.isArray(operations) ? operations : [];
  const given = isRecord(input) ? input : {};
  const issues = batchSetupIssues(list, given);
  if (issues.length > 0) return { ok: false, issues, previews: [], result: null, checked: [] };
  const byKey = new Map(list.map((item) => [item.key, item]));
  const { batch } = list[0];
  const caller = given.caller ?? testCaller();
  /** @type {{ ref: string, change: { operation: string, target: object, args: object } }[]} */
  const changes = [];
  const previews = [];
  for (const [index, item] of given.changes.entries()) {
    const ref = isText(item.ref) ? item.ref : `c${index + 1}`;
    const definition = byKey.get(item.operation);
    if (!definition) {
      issues.push(`${ref}: ${String(item.operation)} is not one of the operations`);
      continue;
    }
    const change = { operation: definition.key, target: given.target, args: item.args ?? {} };
    const preview = await definition.preview(caller, change, { ref, earlier: [...changes] });
    issues.push(...previewAnswerIssues(definition, change, preview).map((issue) => `${ref}: ${issue}`));
    previews.push(preview);
    const previewed = isRecord(preview) && preview.status === 'ready' && isRecord(preview.change);
    changes.push({ ref, change: previewed ? preview.change : change });
  }
  const versions = [...new Set(previews.filter((preview) => isRecord(preview) && preview.status === 'ready').map((preview) => preview.targetVersion))];
  if (versions.length > 1) issues.push('the previews of one batch must return one targetVersion');
  const confirmed = { target: given.target, targetVersion: versions[0] ?? null, confirmationId: 'testkit-batch', changes };
  const kinds = Object.fromEntries(list.map((item) => [item.key, item.kind]));
  issues.push(...changeBatchIssues(confirmed, kinds).map((code) => `batch: ${code}`));
  const unconfirmed = { ...confirmed, confirmationId: 'testkit-not-confirmed' };
  issues.push(...(await callerIssues((who) => batch.applyAll(who, unconfirmed), 'applyAll')));
  if (given.apply !== true || issues.length > 0) return { ok: issues.length === 0, issues, previews, result: null, checked: [] };
  const applied = await exerciseBatchApply(batch, confirmed, { ...given, caller });
  return { ok: applied.issues.length === 0, issues: applied.issues, previews, result: applied.result, checked: applied.checked };
}
