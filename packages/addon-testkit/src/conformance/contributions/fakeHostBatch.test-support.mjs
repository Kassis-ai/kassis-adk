/**
 * Test support, not published. How a host decides a batch of confirmed changes, written from
 * the contract: who asks, the proposal, the keys, the previews, then whether the changes can
 * be applied together.
 */
import { changeBatchOutcome, manifestChangePolicy } from '@kassis/addon-sdk';

import { CHANGE_PROBE_KEYS } from './probesChanges.mjs';

/**
 * @param {Record<string, unknown>} probe
 * @param {unknown} manifest
 * @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} options
 * @returns {string | null}
 */
function batchProblem(probe, manifest, options) {
  if (probe.caller !== 'user' && !options.answerWithoutCaller) return 'KADK-618';
  if (probe.proposal !== 'confirmed' && !options.applyUnconfirmed) return 'KADK-619';
  if (probe.previews !== 'all' && !options.batchWithoutPreviews) return 'KADK-619';
  if (probe.list !== 'confirmed' && !options.hashEachChangeAlone) return 'KADK-619';
  const policy = manifestChangePolicy(manifest);
  for (const key of options.applyAnyKey ? [] : (CHANGE_PROBE_KEYS[String(probe.keys)] ?? [''])) {
    if (policy.never.includes(key) && !options.ignoreNever) return 'KADK-227';
    if (!policy.never.includes(key) && !policy.operations.includes(key)) return 'KADK-226';
  }
  if (probe.versions !== 'same' && !options.mixedVersions) return 'KADK-624';
  if (probe.refs === 'none' || options.anyLocalRef) return null;
  const together = probe.batch === 'offered' && probe.addons === 'one' && probe.targets === 'same';
  return together && probe.refs === 'earlier_create' ? null : 'KADK-624';
}

/**
 * @param {Record<string, unknown>} probe
 * @param {unknown} manifest
 * @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} options
 */
export function decideBatch(probe, manifest, options) {
  const code = batchProblem(probe, manifest, options);
  if (code) return { refused: true, code };
  const together = probe.batch === 'offered' && probe.addons === 'one' && probe.targets === 'same';
  const atomic = options.alwaysAtomic || (together && !options.neverAtomic);
  return { refused: false, code: null, mode: atomic ? 'atomic' : 'split' };
}

const applied = { status: 'applied', record: null };
const held = { status: 'sent_for_approval', requestId: 'r1' };
const CHANGES = ['c1', 'c2'].map((ref) => ({ ref, change: { operation: CHANGE_PROBE_KEYS.listed[0], target: null, args: {} } }));
const BATCH_ANSWERS = {
  applied: [true, applied, applied],
  held: [false, held, held],
  rolled_back: [false, { status: 'skipped', reason: 'rolled_back' }, { status: 'failed', reason: 'conflict' }],
  part_held: [true, applied, held],
  held_but_committed: [true, held, held],
};

/**
 * What a host does with an `applyAll` answer: it refuses an unusable one, and otherwise tells
 * the person whether the changes are applied, wait for approval, or were not applied.
 * @param {Record<string, unknown>} probe
 * @param {import('./fakeHostAnswers.test-support.mjs').FakeContractOptions} options
 */
export function decideBatchResult(probe, options) {
  const [committed, ...results] = BATCH_ANSWERS[String(probe.result)] ?? [true];
  const result = { committed, results: results.map((item, index) => ({ ref: CHANGES[index].ref, result: item })) };
  const outcome = changeBatchOutcome({ changes: CHANGES }, result);
  if (outcome === null && !options.heldCountsAsApplied) return { refused: true, code: 'KADK-624' };
  const mode = options.heldCountsAsApplied && outcome !== 'rolled_back' ? 'applied' : outcome;
  return { refused: false, code: null, mode };
}
