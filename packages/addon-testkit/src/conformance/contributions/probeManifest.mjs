/**
 * The addon the contract probes are about. The kit owns it: a host answers for this manifest
 * and runs no addon code.
 */

export const CONTRACT_PROBE_ADDON_ID = 'adk-contract-probe';

export const COPY = 'acp:note';
export const IN_PLACE = 'acp:ledger';
export const SEALED = 'acp:sealed';
export const OPTED_OUT = 'acp:plain';
export const UNOPENED = 'acp:unopened';
export const UNDECLARED = 'acp:other';
export const STORED_SEALED = 'acp:stored-sealed';
export const STORED_SEALED_CASE = 'acp:stored-sealed-case';
export const EDIT = `${CONTRACT_PROBE_ADDON_ID}.note.edit`;
export const CREATE = `${CONTRACT_PROBE_ADDON_ID}.note.create`;
export const NEVER = `${CONTRACT_PROBE_ADDON_ID}.note.delete`;
export const UNLISTED = `${CONTRACT_PROBE_ADDON_ID}.note.rename`;
export const VIEW = `${CONTRACT_PROBE_ADDON_ID}.notes.view`;

/** One record type at each text policy, two offered changes and one that is never proposed. */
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
  extends: ['analyticsContributor', 'changeOperation', 'documentable', 'flaggable', 'indexText', 'linkable', 'outcomeCounts'],
  resourceTypes: [
    { type: COPY, label: 'Note', abilities: { search: true }, sensitivity: 'standard', searchIndex: 'copy', aiText: true, viewPermissions: [VIEW] },
    { type: IN_PLACE, label: 'Ledger row', abilities: { search: true }, sensitivity: 'standard', searchIndex: 'inPlace', viewPermissions: [VIEW] },
    { type: SEALED, label: 'Sealed note', abilities: {}, sensitivity: 'mnpi', viewPermissions: [VIEW] },
    { type: OPTED_OUT, label: 'Plain note', abilities: { search: true }, sensitivity: 'confidential', viewPermissions: [VIEW] },
    { type: UNOPENED, label: 'Type without a view permission', abilities: { search: true }, sensitivity: 'standard' },
  ],
  changes: { operations: [EDIT, CREATE], never: [NEVER] },
});

/**
 * The same addon as a host might hold it in its store: written before the check existed, or
 * edited by hand. Two sealed types say `copy` and `aiText`, which KADK-132 refuses in a new
 * manifest. A host reads a stored manifest defensively and still seals both, in any letter case.
 */
export const CONTRACT_PROBE_STORED_MANIFEST = Object.freeze({
  ...CONTRACT_PROBE_MANIFEST,
  resourceTypes: [
    ...CONTRACT_PROBE_MANIFEST.resourceTypes,
    { type: STORED_SEALED, label: 'Stored sealed note', abilities: { search: true }, sensitivity: 'mnpi', searchIndex: 'copy', aiText: true, viewPermissions: [VIEW] },
    { type: STORED_SEALED_CASE, label: 'Stored sealed note, other letter case', abilities: { search: true }, sensitivity: 'MNPI', searchIndex: 'copy', aiText: true, viewPermissions: [VIEW] },
  ],
});
