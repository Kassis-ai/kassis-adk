/**
 * The writing part of `exerciseChangeBatch`, for `apply: true`. The helper cannot see the
 * addon's data, so the test gives it two functions that read the test data: `snapshot()`
 * returns the state of the target, and `shows(ref, state)` says whether that state shows the
 * change with that local name. Four calls follow, in this order: a target version that moved,
 * a caller without access, the real apply, and the same confirmation again, which must
 * report the present state: still held with the same request, or already applied. With
 * `expectRollback` the real apply must commit and write nothing, and there is no fourth call.
 */
import { changeBatchOutcome, changeBatchResultIssues } from '@kassis/addon-sdk';

import { isRecord, isText, testCaller } from './exerciseShared.mjs';
import { classifyAnswer, classifyThrown } from './outsiderAnswers.mjs';

const OUTSIDER_ISSUE = {
  answered: 'applyAll answered a caller who may not change the record',
  nothing: 'applyAll answered a caller who may not change the record',
  leaky: 'applyAll refused a caller without access with more than a code and a message',
  broken: 'applyAll failed with an error for a caller without access instead of refusing',
};

/** @param {unknown} value @returns {string} */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (!isRecord(value)) return JSON.stringify(value) ?? 'undefined';
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
}

/** @param {() => unknown} call */
async function attempt(call) {
  try {
    return { answer: await call(), thrown: null };
  } catch (error) {
    return { answer: null, thrown: error ?? new Error('thrown without a value') };
  }
}

/** @param {unknown} answer @returns {Record<string, unknown>[]} */
function resultsOf(answer) {
  const rows = isRecord(answer) && Array.isArray(answer.results) ? answer.results : [];
  return rows.map((row) => (isRecord(row) && isRecord(row.result) ? { ref: row.ref, ...row.result } : {}));
}

/** @param {Record<string, unknown>} input what the test gave `exerciseChangeBatch` */
export function batchApplySetupIssues(input) {
  if (input.apply !== true) return [];
  const reason = input.skipOutsider;
  return [
    ...(typeof input.snapshot === 'function' ? [] : ['apply: true needs snapshot(): the state of the target, read from the test data']),
    ...(typeof input.shows === 'function' ? [] : ['apply: true needs shows(ref, state): whether that state shows the change']),
    ...(reason === undefined || (isText(reason) && reason.trim() !== '') ? [] : ['skipOutsider needs a written reason']),
  ];
}

/** A caller the record's access rule must refuse: another person with no permission. */
function outsiderOf(caller, given) {
  if (given) return given;
  const own = isRecord(caller) && isRecord(caller.principal) ? caller.principal.userId : null;
  return testCaller({ principal: { kind: 'user', userId: own === 9001 ? 9101 : 9001, email: 'outsider@example.com' } });
}

/**
 * @param {{ applyAll: (caller: unknown, batch: object) => Promise<unknown> }} batch
 * @param {{ targetVersion: string | null, confirmationId: string, changes: { ref: string }[] }} confirmed
 * @param {{ caller: unknown, snapshot: () => unknown, shows: (ref: string, state: unknown) => unknown, outsider?: unknown, skipOutsider?: string, expectRollback?: boolean }} input
 */
export async function exerciseBatchApply(batch, confirmed, input) {
  /** @type {string[]} */
  const issues = [];
  const checked = [];
  const before = await input.snapshot();
  const start = stable(before);
  for (const { ref } of confirmed.changes) {
    if (await input.shows(ref, before)) issues.push(`${ref}: shows() is already true before the apply, so it proves nothing`);
  }
  if (issues.length > 0) return { issues, result: null, checked };

  const moved = { ...confirmed, targetVersion: `${confirmed.targetVersion ?? 'none'}-testkit-moved`, confirmationId: 'testkit-batch-moved' };
  const stale = await attempt(() => batch.applyAll(input.caller, moved));
  const conflict = isRecord(stale.answer) && stale.answer.committed === false && resultsOf(stale.answer).some((row) => row.status === 'failed' && row.reason === 'conflict');
  if (!conflict) issues.push('applyAll must commit nothing and report conflict when the target version has moved');
  const afterMoved = stable(await input.snapshot());
  if (afterMoved !== start) issues.push('applyAll wrote although the target version had moved');
  checked.push('moved_version');

  if (input.skipOutsider === undefined) {
    const refused = await attempt(() => batch.applyAll(outsiderOf(input.caller, input.outsider), { ...confirmed, confirmationId: 'testkit-batch-outsider' }));
    const outcome = refused.thrown ? classifyThrown(refused.thrown).outcome : classifyAnswer(refused.answer, 'changeApplyAll');
    if (outcome !== 'refused') issues.push(OUTSIDER_ISSUE[outcome]);
    if (stable(await input.snapshot()) !== afterMoved) issues.push('applyAll wrote for a caller who may not change the record');
    checked.push('outsider');
  }
  if (issues.length > 0) return { issues, result: null, checked };

  const result = await batch.applyAll(input.caller, confirmed);
  issues.push(...changeBatchResultIssues(confirmed, result).map((code) => `applyAll result: ${code}`));
  const outcome = changeBatchOutcome(confirmed, result);
  const after = await input.snapshot();
  const end = stable(after);
  if (outcome === null) return { issues, result, checked };
  if (outcome === 'applied') {
    for (const row of resultsOf(result)) {
      if (row.status === 'applied' && !(await input.shows(String(row.ref), after))) issues.push(`${String(row.ref)}: reported as applied, and the state does not show it`);
    }
  } else if (end !== start) {
    issues.push(outcome === 'held' ? 'applyAll wrote although the batch is held for approval' : 'applyAll wrote although it reported that nothing was committed');
  }
  if (input.expectRollback === true || outcome === 'rolled_back') {
    if (input.expectRollback !== true) issues.push('applyAll did not apply the batch: use test data on which the changes can be made, or say expectRollback');
    else if (outcome !== 'rolled_back') issues.push('applyAll must commit nothing for a batch with a change that cannot be made');
    else checked.push('rollback');
    return { issues, result, checked };
  }
  checked.push(outcome === 'held' ? 'held' : 'apply');

  const again = await attempt(() => batch.applyAll(input.caller, confirmed));
  const second = resultsOf(again.answer);
  const repeated = changeBatchOutcome(confirmed, again.answer);
  if (outcome === 'held') {
    const sameRequest = repeated === 'held' && stable(second.map((row) => row.requestId)) === stable(resultsOf(result).map((row) => row.requestId));
    if (repeated === 'applied') issues.push('a second applyAll on a batch held for approval claimed it is applied, while the approval still waits');
    else if (!sameRequest) issues.push('a second applyAll on a batch held for approval must answer sent_for_approval with the same requestId and committed: false');
  } else if (repeated !== 'applied' || !second.every((row) => row.status === 'skipped' && row.reason === 'already_applied')) {
    issues.push('a second applyAll with the same confirmationId must answer committed: true with already_applied for every change');
  }
  if (stable(await input.snapshot()) !== end) issues.push('a second applyAll with the same confirmationId wrote again');
  checked.push('second_apply');
  return { issues, result, checked };
}
