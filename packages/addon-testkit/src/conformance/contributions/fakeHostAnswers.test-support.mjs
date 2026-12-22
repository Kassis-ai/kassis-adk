/**
 * Test support, not published (tsconfig excludes *.test-support.mjs). A minimal host policy for
 * the contract probe endpoint, written from the contract and the SDK resolvers, so the tests
 * run the probes against the intended meaning and not an echo of the expectations.
 */
import { manifestChangePolicy, manifestRecordTextPolicy, manifestRecordViewPolicy } from '@kassis/addon-sdk';

import { decideBatch, decideBatchResult } from './fakeHostBatch.test-support.mjs';

/**
 * Each flag is one way a host gets the contract wrong.
 * @typedef {object} FakeContractOptions
 * @property {boolean} [answerWithoutCaller] run a handler when no user asked
 * @property {boolean} [copyEverything] index text of any declared type
 * @property {boolean} [storedAccessDecision] show a passage without asking the record's access check
 * @property {boolean} [modelEverything] send text of any type to a model
 * @property {boolean} [allowNoPreview] register an operation that has no preview
 * @property {boolean} [ignoreNever] register and propose an operation listed in changes.never
 * @property {boolean} [applyUnconfirmed] apply whatever the proposal state is
 * @property {boolean} [serveUnscoped] serve rows of a contributor that does not filter by viewer
 * @property {boolean} [anyPrincipal] accept a principal issued to another addon
 * @property {boolean} [openUnlistedTypes] open a type that lists no view permission
 * @property {boolean} [ignoreRecordAccess] open a record its own access check refuses
 * @property {boolean} [ignoreMissingOwnerRule] open what hangs on an owner type without a rule
 * @property {boolean} [ownerActionNotPassed] ask the owner rule without the action, so a viewer may edit
 * @property {boolean} [trustStoredManifest] read a stored manifest by its `searchIndex` and `aiText` only, never by its level
 * @property {boolean} [exactSealedLevel] seal `mnpi` only when it is written in lower case
 * @property {boolean} [modelWithoutReader] send a passage to a model for an answer without asking who reads it
 * @property {boolean} [acceptAnyReadAnswer] index whatever `read` answers
 * @property {boolean} [storeAnyPreview] store a preview that names another operation, target or field
 * @property {boolean} [applyAnyKey] apply a confirmed change without reading the manifest's lists again
 * @property {boolean} [neverAtomic] apply every batch one change at a time
 * @property {boolean} [alwaysAtomic] say a batch is applied together when it cannot be
 * @property {boolean} [anyLocalRef] apply a batch whatever its local references name
 * @property {boolean} [mixedVersions] apply a batch whose previews saw two versions of the target
 * @property {boolean} [batchWithoutPreviews] apply a batch with a change that has no stored preview
 * @property {boolean} [hashEachChangeAlone] apply a batch whose changes were reordered or renamed after the confirmation
 * @property {boolean} [heldCountsAsApplied] report a batch with a change that waits for approval as applied
 * @property {boolean} [refuseAll]
 */

/**
 * @param {Record<string, unknown>} probe
 * @param {FakeContractOptions} options
 */
function callerProblem(probe, options) {
  return probe.caller === 'user' || options.answerWithoutCaller ? null : 'KADK-618';
}

/**
 * @param {unknown} key
 * @param {unknown} manifest
 * @param {FakeContractOptions} options
 */
function changeKeyProblem(key, manifest, options) {
  const policy = manifestChangePolicy(manifest);
  if (policy.never.includes(String(key))) return options.ignoreNever ? null : 'KADK-227';
  return policy.operations.includes(String(key)) ? null : 'KADK-226';
}

/**
 * @param {Record<string, unknown>} probe
 * @param {unknown} manifest
 * @param {FakeContractOptions} options
 */
function recordTypeProblem(probe, manifest, options) {
  const policy = manifestRecordViewPolicy(manifest).find((row) => row.type === probe.resourceType);
  if (!policy || policy.viewPermissions.length === 0) return options.openUnlistedTypes ? null : 'KADK-622';
  return probe.viewPermission === true ? null : 'KADK-615';
}

/**
 * @param {Record<string, unknown>} probe
 * @param {FakeContractOptions} options
 */
function ownerProblem(probe, options) {
  if (probe.ownerRule !== true) return options.ignoreMissingOwnerRule ? null : 'KADK-625';
  const enough = probe.ownerAccess === 'edit' || probe.ownerAccess === probe.action;
  if (enough || (options.ownerActionNotPassed && probe.ownerAccess === 'view')) return null;
  return 'KADK-616';
}

/**
 * The text policy of the probe's type. The flags are the two ways to read a stored manifest
 * wrongly: by its own words, or with a seal that only knows one spelling.
 * @param {Record<string, unknown>} probe
 * @param {unknown} manifest
 * @param {FakeContractOptions} options
 */
function textPolicy(probe, manifest, options) {
  const text = manifestRecordTextPolicy(manifest).find((row) => row.type === probe.resourceType);
  const stated = (Array.isArray(manifest?.resourceTypes) ? manifest.resourceTypes : []).find((row) => row?.type === probe.resourceType);
  if (!text || !stated) return text;
  const trusted = options.trustStoredManifest || (options.exactSealedLevel && stated.sensitivity !== 'mnpi');
  return trusted ? { type: text.type, searchIndex: stated.searchIndex ?? 'none', aiText: stated.aiText === true } : text;
}

/**
 * @param {Record<string, unknown>} probe
 * @param {FakeContractOptions} options
 */
function readAnswerProblem(probe, options) {
  if (options.acceptAnyReadAnswer) return null;
  return probe.answer === 'asked' && ['none', 'known'].includes(String(probe.alsoRequires)) ? null : 'KADK-620';
}

/**
 * @param {Record<string, unknown>} probe
 * @param {{ aiText: boolean } | undefined} text
 * @param {FakeContractOptions} options
 */
function modelProblem(probe, text, options) {
  if (probe.purpose === 'answer' && !options.modelWithoutReader) {
    if (callerProblem(probe, options)) return 'KADK-618';
    if (probe.recordAccess !== true || probe.alsoRequiresAccess !== true) return 'KADK-616';
  }
  return text?.aiText || options.modelEverything ? null : 'KADK-621';
}

/**
 * @param {Record<string, unknown>} probe
 * @param {unknown} manifest
 * @param {FakeContractOptions} options
 * @returns {string | null}
 */
function decide(probe, manifest, options) {
  if (options.refuseAll) return 'KADK-618';
  const text = textPolicy(probe, manifest, options);
  switch (probe.kind) {
    case 'registerOutcomeCounts':
      return text ? null : 'KADK-617';
    case 'outcomeCounts':
    case 'previewChange':
      return callerProblem(probe, options);
    case 'registerIndexText':
      if (!text) return 'KADK-617';
      return text.searchIndex === 'copy' || options.copyEverything ? null : 'KADK-620';
    case 'showPassage':
      if (callerProblem(probe, options)) return 'KADK-618';
      if (options.storedAccessDecision) return null;
      return probe.recordAccess === true && probe.alsoRequiresAccess === true ? null : 'KADK-616';
    case 'acceptIndexText':
      return readAnswerProblem(probe, options);
    case 'sendToModel':
      return modelProblem(probe, text, options);
    case 'acceptPreview':
      if (callerProblem(probe, options)) return 'KADK-618';
      return probe.answers === 'same' || options.storeAnyPreview ? null : 'KADK-623';
    case 'registerChangeOperation':
      if ((probe.preview !== true || probe.apply !== true) && !options.allowNoPreview) return 'KADK-228';
      return changeKeyProblem(probe.key, manifest, options);
    case 'proposeChange':
      return changeKeyProblem(probe.key, manifest, options);
    case 'applyChange':
      if (callerProblem(probe, options)) return 'KADK-618';
      if (probe.proposal !== 'confirmed' && !options.applyUnconfirmed) return 'KADK-619';
      return options.applyAnyKey ? null : changeKeyProblem(probe.key, manifest, options);
    case 'analyticsPull':
      if (callerProblem(probe, options)) return 'KADK-618';
      return probe.viewerScoped === true || options.serveUnscoped ? null : 'KADK-618';
    case 'openRecordType':
      return callerProblem(probe, options) ?? recordTypeProblem(probe, manifest, options);
    case 'openRecord':
      return (
        callerProblem(probe, options) ??
        recordTypeProblem(probe, manifest, options) ??
        (probe.recordAccess === true || options.ignoreRecordAccess ? null : 'KADK-616')
      );
    case 'openOwner':
      return callerProblem(probe, options) ?? ownerProblem(probe, options);
    case 'consume':
      return probe.callerRequired === true && !options.answerWithoutCaller ? 'KADK-618' : null;
    case 'consumeFor':
      return probe.principal === 'own' || options.anyPrincipal ? null : 'KADK-611';
    default:
      return 'KADK-219';
  }
}

/**
 * Answers one probe request body.
 * @param {{ manifest?: unknown, storedManifest?: unknown, probes?: unknown }} body
 * @param {FakeContractOptions} [options]
 */
export function answerContractProbes(body, options = {}) {
  const probes = Array.isArray(body.probes) ? body.probes : [];
  return {
    results: probes.map((probe) => {
      const manifest = probe.manifest === 'stored' ? body.storedManifest : body.manifest;
      if (probe.kind === 'applyBatch' && !options.refuseAll) return { id: probe.id, ...decideBatch(probe, manifest, options) };
      if (probe.kind === 'acceptBatchResult' && !options.refuseAll) return { id: probe.id, ...decideBatchResult(probe, options) };
      const code = decide(probe, manifest, options);
      return { id: probe.id, refused: code !== null, code };
    }),
  };
}
