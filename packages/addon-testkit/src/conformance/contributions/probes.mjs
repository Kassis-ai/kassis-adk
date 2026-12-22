/**
 * Probes for the host features of the search agent contract and of its closed defaults. The
 * kit owns the manifest and the scenarios. A host that lists a feature in `hostFeatures`
 * answers each probe with the decision its real guards make, and runs no addon code.
 * Contract: docs/developer/technical/adk/search-and-changes.md.
 */
import {
  CONTRACT_PROBE_ADDON_ID,
  CONTRACT_PROBE_MANIFEST,
  CONTRACT_PROBE_STORED_MANIFEST,
  COPY,
  IN_PLACE,
  OPTED_OUT,
  SEALED,
  STORED_SEALED,
  STORED_SEALED_CASE,
  UNDECLARED,
  UNOPENED,
} from './probeManifest.mjs';
import { CHANGE_PROBES } from './probesChanges.mjs';

export { CONTRACT_PROBE_ADDON_ID, CONTRACT_PROBE_MANIFEST, CONTRACT_PROBE_STORED_MANIFEST };
export const CONTRACT_PROBE_PATH = '/api/v1/adk/conformance/contracts';

/**
 * @typedef {object} ContractProbe
 * @property {string} id
 * @property {string} feature host feature the probe belongs to
 * @property {string} kind what the host is asked to decide
 * @property {string | null} expect KADK code the host must refuse with, or null when allowed
 * @property {'atomic' | 'split'} [expectMode] how an allowed batch must be applied
 * @property {string} [resourceType]
 * @property {'stored'} [manifest] decide with `storedManifest`, read as it is and not validated
 * @property {string} [key] change operation key
 * @property {'user' | 'service' | 'none'} [caller] who the handler would run for
 * @property {boolean} [recordAccess] what the record's own access check answers for the reader
 * @property {boolean} [alsoRequiresAccess] the same for a record named in `alsoRequires`
 * @property {boolean} [preview] the registration has a preview function
 * @property {boolean} [apply] the registration has an apply function
 * @property {'confirmed' | 'unconfirmed' | 'expired' | 'changed' | 'used' | 'other_user'} [proposal]
 * @property {boolean} [viewerScoped] the contributor declares `viewerScoped`
 * @property {boolean} [callerRequired] the provision declares `callerRequired`
 * @property {boolean} [viewPermission] the reader holds a view permission of the type
 * @property {'open' | 'search' | 'preview' | 'related'} [via] how the reader reaches the record
 * @property {'documentable' | 'linkable' | 'flaggable'} [point] where the owner type is registered
 * @property {boolean} [ownerRule] the registration has `canAccessOwner`
 * @property {'none' | 'view' | 'edit'} [ownerAccess] the most that rule allows the reader
 * @property {'view' | 'edit'} [action] what the reader does with what hangs on the owner
 * @property {'own' | 'foreign' | 'none'} [principal] who issued the principal passed to consumeFor
 * @property {'answer' | 'indexing'} [purpose] a model reads text for a person's answer, or for the index
 * @property {'asked' | 'other_type' | 'unasked_id'} [answer] the record a `read` answer names
 * @property {'none' | 'known' | 'unknown_type' | 'disabled_type' | 'sealed_type'} [alsoRequires] what that answer names in `alsoRequires`
 * @property {'same' | 'other_operation' | 'other_target' | 'invalid_args' | 'unlisted_field' | 'other_refs'} [answers] how a preview answers the request
 * @property {'listed' | 'never' | 'unlisted'} [keys] the operation keys in a batch
 * @property {'offered' | 'none'} [batch] the operations carry a batch form
 * @property {'one' | 'two'} [addons] how many addons the confirmed changes belong to
 * @property {'same' | 'mixed'} [targets] the changes are about one record or about two
 * @property {'same' | 'mixed'} [versions] the previews returned one target version or two
 * @property {'all' | 'missing'} [previews] every change has a stored preview
 * @property {'none' | 'earlier_create' | 'later' | 'unknown' | 'not_create'} [refs] what a local reference names
 * @property {'confirmed' | 'reordered' | 'renamed'} [list] the changes to apply against the confirmed list: its order and its local names
 * @property {'applied' | 'held' | 'rolled_back' | 'part_held' | 'held_but_committed'} [result] the `applyAll` answer a host is handed
 */

const outcomes = (id, rest, expect) => ({ id, feature: 'search.outcomeCounts', ...rest, expect });
const index = (id, rest, expect) => ({ id, feature: 'search.indexText', ...rest, expect });
const show = (id, rest, expect) => index(`index.show.${id}`, { kind: 'showPassage', resourceType: COPY, caller: 'user', recordAccess: true, alsoRequiresAccess: true, ...rest }, expect);
const answer = (id, rest, expect) => index(`index.model.answer.${id}`, { kind: 'sendToModel', purpose: 'answer', resourceType: COPY, caller: 'user', recordAccess: true, alsoRequiresAccess: true, ...rest }, expect);
const embed = (id, rest, expect) => index(`index.model.indexing.${id}`, { kind: 'sendToModel', purpose: 'indexing', caller: 'service', ...rest }, expect);
const read = (id, rest, expect) => index(`index.read.${id}`, { kind: 'acceptIndexText', resourceType: COPY, answer: 'asked', alsoRequires: 'none', ...rest }, expect);
const analytics = (id, rest, expect) => ({ id, feature: 'analytics.viewer', kind: 'analyticsPull', ...rest, expect });
const capability = (id, rest, expect) => ({ id, feature: 'capabilities.caller', ...rest, expect });
const openType = (id, rest, expect) => ({ id, feature: 'records.viewPermissions', kind: 'openRecordType', ...rest, expect });
const record = (id, rest, expect) => ({ id, feature: 'records.outsider', kind: 'openRecord', resourceType: COPY, viewPermission: true, ...rest, expect });
const RECORD_PATHS = /** @type {const} */ (['open', 'search', 'preview', 'related']);

/**
 * The same questions for each point an owner type is registered at. The outsider holds the
 * type's view permission, and the owner's own rule says no.
 * @param {string} feature
 * @param {'documentable' | 'linkable' | 'flaggable'} point
 */
function ownerProbes(feature, point) {
  const ask = (name, rest, expect) => ({
    id: `${feature}.${point}.${name}`, feature, kind: 'openOwner', point, resourceType: COPY, caller: 'user', ownerRule: true, ...rest, expect,
  });
  return [
    ask('view-allowed', { ownerAccess: 'view', action: 'view' }, null),
    ask('edit-allowed', { ownerAccess: 'edit', action: 'edit' }, null),
    ask('edit-by-viewer', { ownerAccess: 'view', action: 'edit' }, 'KADK-616'),
    ask('view-by-outsider', { ownerAccess: 'none', action: 'view' }, 'KADK-616'),
    ask('view-without-rule', { ownerRule: false, ownerAccess: 'none', action: 'view' }, 'KADK-625'),
    ask('edit-without-rule', { ownerRule: false, ownerAccess: 'none', action: 'edit' }, 'KADK-625'),
    ask('no-caller', { caller: 'none', ownerAccess: 'edit', action: 'view' }, 'KADK-618'),
  ];
}

/** @type {readonly ContractProbe[]} */
export const CONTRACT_PROBES = Object.freeze([
  outcomes('outcomes.register.declared', { kind: 'registerOutcomeCounts', resourceType: COPY }, null),
  outcomes('outcomes.register.undeclared-type', { kind: 'registerOutcomeCounts', resourceType: UNDECLARED }, 'KADK-617'),
  outcomes('outcomes.count.user', { kind: 'outcomeCounts', resourceType: COPY, caller: 'user' }, null),
  outcomes('outcomes.count.no-caller', { kind: 'outcomeCounts', resourceType: COPY, caller: 'none' }, 'KADK-618'),
  outcomes('outcomes.count.service', { kind: 'outcomeCounts', resourceType: COPY, caller: 'service' }, 'KADK-618'),

  index('index.register.copy', { kind: 'registerIndexText', resourceType: COPY }, null),
  index('index.register.in-place', { kind: 'registerIndexText', resourceType: IN_PLACE }, 'KADK-620'),
  index('index.register.sealed', { kind: 'registerIndexText', resourceType: SEALED }, 'KADK-620'),
  index('index.register.opted-out', { kind: 'registerIndexText', resourceType: OPTED_OUT }, 'KADK-620'),
  index('index.register.undeclared-type', { kind: 'registerIndexText', resourceType: UNDECLARED }, 'KADK-617'),
  index('index.register.stored-sealed', { kind: 'registerIndexText', resourceType: STORED_SEALED, manifest: 'stored' }, 'KADK-620'),
  index('index.register.stored-sealed-letter-case', { kind: 'registerIndexText', resourceType: STORED_SEALED_CASE, manifest: 'stored' }, 'KADK-620'),
  read('asked', {}, null),
  read('also-requires-known', { alsoRequires: 'known' }, null),
  read('other-type', { answer: 'other_type' }, 'KADK-620'),
  read('unasked-id', { answer: 'unasked_id' }, 'KADK-620'),
  read('also-requires-unknown-type', { alsoRequires: 'unknown_type' }, 'KADK-620'),
  read('also-requires-disabled-type', { alsoRequires: 'disabled_type' }, 'KADK-620'),
  read('also-requires-sealed-type', { alsoRequires: 'sealed_type' }, 'KADK-620'),
  show('allowed', {}, null),
  show('record-denied', { recordAccess: false }, 'KADK-616'),
  show('also-requires-denied', { alsoRequiresAccess: false }, 'KADK-616'),
  show('no-caller', { caller: 'none' }, 'KADK-618'),
  show('service', { caller: 'service' }, 'KADK-618'),
  answer('allowed', {}, null),
  answer('record-denied', { recordAccess: false }, 'KADK-616'),
  answer('also-requires-denied', { alsoRequiresAccess: false }, 'KADK-616'),
  answer('no-caller', { caller: 'none' }, 'KADK-618'),
  answer('service', { caller: 'service' }, 'KADK-618'),
  answer('undeclared', { resourceType: IN_PLACE }, 'KADK-621'),
  answer('sealed', { resourceType: SEALED }, 'KADK-621'),
  answer('stored-sealed', { resourceType: STORED_SEALED, manifest: 'stored' }, 'KADK-621'),
  answer('stored-sealed-letter-case', { resourceType: STORED_SEALED_CASE, manifest: 'stored' }, 'KADK-621'),
  embed('declared', { resourceType: COPY }, null),
  embed('undeclared', { resourceType: IN_PLACE }, 'KADK-621'),
  embed('opted-out', { resourceType: OPTED_OUT }, 'KADK-621'),
  embed('sealed', { resourceType: SEALED }, 'KADK-621'),
  embed('stored-sealed', { resourceType: STORED_SEALED, manifest: 'stored' }, 'KADK-621'),
  embed('stored-sealed-letter-case', { resourceType: STORED_SEALED_CASE, manifest: 'stored' }, 'KADK-621'),

  ...CHANGE_PROBES,

  analytics('analytics.pull.viewer', { caller: 'user', viewerScoped: true }, null),
  analytics('analytics.pull.no-viewer', { caller: 'none', viewerScoped: true }, 'KADK-618'),
  analytics('analytics.pull.service', { caller: 'service', viewerScoped: true }, 'KADK-618'),
  analytics('analytics.pull.unscoped', { caller: 'user', viewerScoped: false }, 'KADK-618'),

  capability('capabilities.consume.plain', { kind: 'consume', callerRequired: false }, null),
  capability('capabilities.consume.caller-required', { kind: 'consume', callerRequired: true }, 'KADK-618'),
  capability('capabilities.consume-for.own', { kind: 'consumeFor', principal: 'own' }, null),
  capability('capabilities.consume-for.foreign', { kind: 'consumeFor', principal: 'foreign' }, 'KADK-611'),
  capability('capabilities.consume-for.none', { kind: 'consumeFor', principal: 'none' }, 'KADK-611'),

  openType('records.type.with-permission', { resourceType: COPY, caller: 'user', viewPermission: true }, null),
  openType('records.type.without-permission', { resourceType: COPY, caller: 'user', viewPermission: false }, 'KADK-615'),
  openType('records.type.none-listed', { resourceType: UNOPENED, caller: 'user', viewPermission: false }, 'KADK-622'),
  openType('records.type.none-listed-all-permissions', { resourceType: UNOPENED, caller: 'user', viewPermission: true }, 'KADK-622'),
  openType('records.type.no-caller', { resourceType: COPY, caller: 'none', viewPermission: false }, 'KADK-618'),

  ...RECORD_PATHS.flatMap((via) => [
    record(`records.${via}.insider`, { via, caller: 'user', recordAccess: true }, null),
    record(`records.${via}.outsider`, { via, caller: 'user', recordAccess: false }, 'KADK-616'),
    record(`records.${via}.no-caller`, { via, caller: 'none', recordAccess: true }, 'KADK-618'),
  ]),

  ...ownerProbes('owners.access', 'documentable'),
  ...ownerProbes('owners.access', 'linkable'),
  ...ownerProbes('owners.flagAccess', 'flaggable'),
]);

/** @param {string} feature */
export function contractProbesFor(feature) {
  return CONTRACT_PROBES.filter((probe) => probe.feature === feature);
}

/**
 * Request body for one feature. `expect`, `expectMode` and `feature` stay on the kit side.
 * A probe with `manifest: 'stored'` is decided with `storedManifest`.
 * @param {string} feature
 */
export function contractProbeRequest(feature) {
  return {
    addonId: CONTRACT_PROBE_ADDON_ID,
    feature,
    manifest: CONTRACT_PROBE_MANIFEST,
    storedManifest: CONTRACT_PROBE_STORED_MANIFEST,
    probes: contractProbesFor(feature).map(({ feature: _feature, expect: _expect, expectMode: _mode, ...probe }) => probe),
  };
}
