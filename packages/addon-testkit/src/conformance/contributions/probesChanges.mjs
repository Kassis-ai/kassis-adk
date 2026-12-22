/**
 * Probes for change operations and for the batch form. Every probe that applies something
 * names the caller, the proposal state and the operation key, so a host cannot pass by
 * checking one of them only.
 */
import { COPY, CREATE, EDIT, NEVER, UNLISTED } from './probeManifest.mjs';

const change = (id, rest, expect) => ({ id, feature: 'changes.operations', ...rest, expect });
const register = (id, rest, expect) => change(`changes.register.${id}`, { kind: 'registerChangeOperation', key: EDIT, resourceType: COPY, preview: true, apply: true, ...rest }, expect);
const apply = (id, rest, expect) => change(`changes.apply.${id}`, { kind: 'applyChange', key: EDIT, caller: 'user', proposal: 'confirmed', ...rest }, expect);
const accept = (id, answers, expect) => change(`changes.preview.answer.${id}`, { kind: 'acceptPreview', key: EDIT, caller: 'user', answers }, expect);

/**
 * One batch: an addon that offers the batch form, a signed-in user, a confirmed proposal, one
 * target at one version, listed keys, every change previewed, no local reference, and the
 * changes as they were confirmed: same order, same local names.
 */
const batch = (id, rest, expect, expectMode) => ({
  id: `batch.apply.${id}`, feature: 'changes.batch', kind: 'applyBatch', keys: 'listed', caller: 'user', proposal: 'confirmed', batch: 'offered',
  addons: 'one', targets: 'same', versions: 'same', previews: 'all', refs: 'none', list: 'confirmed', ...rest, expect, ...(expectMode ? { expectMode } : {}),
});

/** What the host does with an `applyAll` answer, and what it then tells the person (`mode`). */
const answer = (id, result, expect, expectMode) => ({
  id: `batch.result.${id}`, feature: 'changes.batch', kind: 'acceptBatchResult', result, expect, ...(expectMode ? { expectMode } : {}),
});

export const CHANGE_PROBES = Object.freeze([
  register('declared', {}, null),
  register('undeclared', { key: UNLISTED }, 'KADK-226'),
  register('never', { key: NEVER }, 'KADK-227'),
  register('no-preview', { preview: false }, 'KADK-228'),
  register('no-apply', { apply: false }, 'KADK-228'),
  change('changes.propose.never', { kind: 'proposeChange', key: NEVER, caller: 'user' }, 'KADK-227'),
  change('changes.propose.unlisted', { kind: 'proposeChange', key: UNLISTED, caller: 'user' }, 'KADK-226'),
  change('changes.preview.user', { kind: 'previewChange', key: EDIT, caller: 'user' }, null),
  change('changes.preview.no-caller', { kind: 'previewChange', key: EDIT, caller: 'none' }, 'KADK-618'),
  change('changes.preview.service', { kind: 'previewChange', key: EDIT, caller: 'service' }, 'KADK-618'),
  accept('same', 'same', null),
  accept('other-operation', 'other_operation', 'KADK-623'),
  accept('other-target', 'other_target', 'KADK-623'),
  accept('invalid-args', 'invalid_args', 'KADK-623'),
  accept('unlisted-field', 'unlisted_field', 'KADK-623'),
  accept('other-refs', 'other_refs', 'KADK-623'),
  apply('confirmed', {}, null),
  apply('no-caller', { caller: 'none' }, 'KADK-618'),
  apply('service', { caller: 'service' }, 'KADK-618'),
  apply('never-key', { key: NEVER }, 'KADK-227'),
  apply('unlisted-key', { key: UNLISTED }, 'KADK-226'),
  apply('unconfirmed', { proposal: 'unconfirmed' }, 'KADK-619'),
  apply('expired', { proposal: 'expired' }, 'KADK-619'),
  apply('changed', { proposal: 'changed' }, 'KADK-619'),
  apply('used', { proposal: 'used' }, 'KADK-619'),
  apply('other-user', { proposal: 'other_user' }, 'KADK-619'),

  batch('atomic', {}, null, 'atomic'),
  batch('local-ref', { refs: 'earlier_create' }, null, 'atomic'),
  batch('no-batch-form', { batch: 'none' }, null, 'split'),
  batch('two-addons', { addons: 'two' }, null, 'split'),
  batch('two-targets', { targets: 'mixed' }, null, 'split'),
  batch('local-ref-without-batch-form', { batch: 'none', refs: 'earlier_create' }, 'KADK-624'),
  batch('local-ref-across-addons', { addons: 'two', refs: 'earlier_create' }, 'KADK-624'),
  batch('local-ref-across-targets', { targets: 'mixed', refs: 'earlier_create' }, 'KADK-624'),
  batch('local-ref-to-later', { refs: 'later' }, 'KADK-624'),
  batch('local-ref-unknown', { refs: 'unknown' }, 'KADK-624'),
  batch('local-ref-not-create', { refs: 'not_create' }, 'KADK-624'),
  batch('two-versions', { versions: 'mixed' }, 'KADK-624'),
  batch('no-caller', { caller: 'none' }, 'KADK-618'),
  batch('service', { caller: 'service' }, 'KADK-618'),
  batch('never-key', { keys: 'never' }, 'KADK-227'),
  batch('unlisted-key', { keys: 'unlisted' }, 'KADK-226'),
  batch('missing-preview', { previews: 'missing' }, 'KADK-619'),
  batch('unconfirmed', { proposal: 'unconfirmed' }, 'KADK-619'),
  batch('expired', { proposal: 'expired' }, 'KADK-619'),
  batch('changed', { proposal: 'changed' }, 'KADK-619'),
  batch('used', { proposal: 'used' }, 'KADK-619'),
  batch('other-user', { proposal: 'other_user' }, 'KADK-619'),
  batch('reordered', { list: 'reordered' }, 'KADK-619'),
  batch('renamed', { list: 'renamed', refs: 'earlier_create' }, 'KADK-619'),

  answer('applied', 'applied', null, 'applied'),
  answer('held', 'held', null, 'held'),
  answer('rolled-back', 'rolled_back', null, 'rolled_back'),
  answer('part-held', 'part_held', 'KADK-624'),
  answer('held-but-committed', 'held_but_committed', 'KADK-624'),
]);

export const CHANGE_PROBE_KEYS = Object.freeze({ listed: [CREATE, EDIT], never: [CREATE, NEVER], unlisted: [CREATE, UNLISTED] });
