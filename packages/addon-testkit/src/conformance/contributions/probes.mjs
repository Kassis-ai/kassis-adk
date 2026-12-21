/**
 * Probes for the host features of the search agent contract. The kit owns the manifest and
 * the scenarios. A host that lists a feature in `hostFeatures` answers each probe with the
 * decision its real guards make, and runs no addon code. Contract:
 * docs/developer/technical/adk/search-and-changes.md.
 */

export const CONTRACT_PROBE_PATH = '/api/v1/adk/conformance/contracts';
export const CONTRACT_PROBE_ADDON_ID = 'adk-contract-probe';

const COPY = 'acp:note';
const IN_PLACE = 'acp:ledger';
const SEALED = 'acp:sealed';
const OPTED_OUT = 'acp:plain';
const UNDECLARED = 'acp:other';
const EDIT = `${CONTRACT_PROBE_ADDON_ID}.note.edit`;
const NEVER = `${CONTRACT_PROBE_ADDON_ID}.note.delete`;
const UNLISTED = `${CONTRACT_PROBE_ADDON_ID}.note.rename`;
const VIEW = `${CONTRACT_PROBE_ADDON_ID}.notes.view`;

/** One record type at each text policy, one offered change and one that is never proposed. */
export const CONTRACT_PROBE_MANIFEST = Object.freeze({
  manifestVersion: 2,
  id: CONTRACT_PROBE_ADDON_ID,
  name: 'ADK contract probe',
  version: '1.0.0',
  publisher: 'kassis',
  tier: 1,
  hostApi: '^1.0.0',
  permissions: [{ name: VIEW }],
  provides: [{ capability: `${CONTRACT_PROBE_ADDON_ID}.notes`, version: '1.0.0' }],
  extends: ['analyticsContributor', 'changeOperation', 'indexText', 'outcomeCounts'],
  resourceTypes: [
    { type: COPY, label: 'Note', abilities: { search: true }, sensitivity: 'standard', searchIndex: 'copy', aiText: true, viewPermissions: [VIEW] },
    { type: IN_PLACE, label: 'Ledger row', abilities: { search: true }, sensitivity: 'standard', searchIndex: 'inPlace', viewPermissions: [VIEW] },
    { type: SEALED, label: 'Sealed note', abilities: {}, sensitivity: 'mnpi', viewPermissions: [VIEW] },
    { type: OPTED_OUT, label: 'Plain note', abilities: { search: true }, sensitivity: 'confidential', viewPermissions: [VIEW] },
  ],
  changes: { operations: [EDIT], never: [NEVER] },
});

/**
 * @typedef {object} ContractProbe
 * @property {string} id
 * @property {string} feature host feature the probe belongs to
 * @property {string} kind what the host is asked to decide
 * @property {string | null} expect KADK code the host must refuse with, or null when allowed
 * @property {string} [resourceType]
 * @property {string} [key] change operation key
 * @property {'user' | 'service' | 'none'} [caller] who the handler would run for
 * @property {boolean} [recordAccess] what the record's own access check answers for the reader
 * @property {boolean} [alsoRequiresAccess] the same for a record named in `alsoRequires`
 * @property {boolean} [preview] the registration has a preview function
 * @property {boolean} [apply] the registration has an apply function
 * @property {'confirmed' | 'unconfirmed' | 'expired' | 'changed' | 'used' | 'other_user'} [proposal]
 * @property {boolean} [viewerScoped] the contributor declares `viewerScoped`
 * @property {boolean} [callerRequired] the provision declares `callerRequired`
 * @property {'own' | 'foreign' | 'none'} [principal] who issued the principal passed to consumeFor
 */

const outcomes = (id, rest, expect) => ({ id, feature: 'search.outcomeCounts', ...rest, expect });
const index = (id, rest, expect) => ({ id, feature: 'search.indexText', ...rest, expect });
const change = (id, rest, expect) => ({ id, feature: 'changes.operations', ...rest, expect });
const analytics = (id, rest, expect) => ({ id, feature: 'analytics.viewer', kind: 'analyticsPull', ...rest, expect });
const capability = (id, rest, expect) => ({ id, feature: 'capabilities.caller', ...rest, expect });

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
  index('index.show.allowed', { kind: 'showPassage', resourceType: COPY, caller: 'user', recordAccess: true, alsoRequiresAccess: true }, null),
  index('index.show.record-denied', { kind: 'showPassage', resourceType: COPY, caller: 'user', recordAccess: false, alsoRequiresAccess: true }, 'KADK-616'),
  index('index.show.also-requires-denied', { kind: 'showPassage', resourceType: COPY, caller: 'user', recordAccess: true, alsoRequiresAccess: false }, 'KADK-616'),
  index('index.show.no-caller', { kind: 'showPassage', resourceType: COPY, caller: 'none', recordAccess: true, alsoRequiresAccess: true }, 'KADK-618'),
  index('index.model.declared', { kind: 'sendToModel', resourceType: COPY }, null),
  index('index.model.undeclared', { kind: 'sendToModel', resourceType: IN_PLACE }, 'KADK-621'),
  index('index.model.sealed', { kind: 'sendToModel', resourceType: SEALED }, 'KADK-621'),

  change('changes.register.declared', { kind: 'registerChangeOperation', key: EDIT, resourceType: COPY, preview: true, apply: true }, null),
  change('changes.register.undeclared', { kind: 'registerChangeOperation', key: UNLISTED, resourceType: COPY, preview: true, apply: true }, 'KADK-226'),
  change('changes.register.never', { kind: 'registerChangeOperation', key: NEVER, resourceType: COPY, preview: true, apply: true }, 'KADK-227'),
  change('changes.register.no-preview', { kind: 'registerChangeOperation', key: EDIT, resourceType: COPY, preview: false, apply: true }, 'KADK-228'),
  change('changes.register.no-apply', { kind: 'registerChangeOperation', key: EDIT, resourceType: COPY, preview: true, apply: false }, 'KADK-228'),
  change('changes.propose.never', { kind: 'proposeChange', key: NEVER, caller: 'user' }, 'KADK-227'),
  change('changes.propose.unlisted', { kind: 'proposeChange', key: UNLISTED, caller: 'user' }, 'KADK-226'),
  change('changes.preview.user', { kind: 'previewChange', key: EDIT, caller: 'user' }, null),
  change('changes.preview.no-caller', { kind: 'previewChange', key: EDIT, caller: 'none' }, 'KADK-618'),
  change('changes.preview.service', { kind: 'previewChange', key: EDIT, caller: 'service' }, 'KADK-618'),
  change('changes.apply.confirmed', { kind: 'applyChange', key: EDIT, caller: 'user', proposal: 'confirmed' }, null),
  change('changes.apply.no-caller', { kind: 'applyChange', key: EDIT, caller: 'none', proposal: 'confirmed' }, 'KADK-618'),
  change('changes.apply.unconfirmed', { kind: 'applyChange', key: EDIT, caller: 'user', proposal: 'unconfirmed' }, 'KADK-619'),
  change('changes.apply.expired', { kind: 'applyChange', key: EDIT, caller: 'user', proposal: 'expired' }, 'KADK-619'),
  change('changes.apply.changed', { kind: 'applyChange', key: EDIT, caller: 'user', proposal: 'changed' }, 'KADK-619'),
  change('changes.apply.used', { kind: 'applyChange', key: EDIT, caller: 'user', proposal: 'used' }, 'KADK-619'),
  change('changes.apply.other-user', { kind: 'applyChange', key: EDIT, caller: 'user', proposal: 'other_user' }, 'KADK-619'),

  analytics('analytics.pull.viewer', { caller: 'user', viewerScoped: true }, null),
  analytics('analytics.pull.no-viewer', { caller: 'none', viewerScoped: true }, 'KADK-618'),
  analytics('analytics.pull.service', { caller: 'service', viewerScoped: true }, 'KADK-618'),
  analytics('analytics.pull.unscoped', { caller: 'user', viewerScoped: false }, 'KADK-618'),

  capability('capabilities.consume.plain', { kind: 'consume', callerRequired: false }, null),
  capability('capabilities.consume.caller-required', { kind: 'consume', callerRequired: true }, 'KADK-618'),
  capability('capabilities.consume-for.own', { kind: 'consumeFor', principal: 'own' }, null),
  capability('capabilities.consume-for.foreign', { kind: 'consumeFor', principal: 'foreign' }, 'KADK-611'),
  capability('capabilities.consume-for.none', { kind: 'consumeFor', principal: 'none' }, 'KADK-611'),
]);

/** @param {string} feature */
export function contractProbesFor(feature) {
  return CONTRACT_PROBES.filter((probe) => probe.feature === feature);
}

/**
 * Request body for one feature. `expect` and `feature` stay on the kit side.
 * @param {string} feature
 */
export function contractProbeRequest(feature) {
  return {
    addonId: CONTRACT_PROBE_ADDON_ID,
    feature,
    manifest: CONTRACT_PROBE_MANIFEST,
    probes: contractProbesFor(feature).map(({ feature: _feature, expect: _expect, ...probe }) => probe),
  };
}
