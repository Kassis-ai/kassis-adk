import { HOST_FEATURE_IDS, HOST_FEATURE_METHODS, unknownHostFeaturesOf } from '@kassis/addon-sdk';

import { conformanceCase } from '../result.mjs';
import { CONTRACT_PROBE_PATH, contractProbesFor } from './probes.mjs';

/**
 * @typedef {{ status: number, parsed: unknown }} ProbeResponse
 * @typedef {{ declared: readonly string[], unknown?: readonly string[], answers: Record<string, ProbeResponse>, anonymous: { status: number } | null }} ContractSnapshot
 * @typedef {{ refused: boolean, code: string | null, mode: string | null }} ProbeAnswer
 */

/** @param {unknown} value */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * @param {ProbeResponse | undefined} response
 * @returns {Map<string, ProbeAnswer>}
 */
function answersOf(response) {
  /** @type {Map<string, ProbeAnswer>} */
  const answers = new Map();
  const body = response && response.status === 200 && isRecord(response.parsed) ? response.parsed : {};
  const results = Array.isArray(body.results) ? body.results : [];
  for (const row of results) {
    if (!isRecord(row) || typeof row.id !== 'string' || typeof row.refused !== 'boolean') continue;
    answers.set(row.id, { refused: row.refused, code: typeof row.code === 'string' ? row.code : null, mode: typeof row.mode === 'string' ? row.mode : null });
  }
  return answers;
}

/**
 * @param {{ id: string, expect: string | null, expectMode?: string }} probe
 * @param {ProbeAnswer | undefined} answer
 */
function probeProblem(probe, answer) {
  if (!answer) return `${probe.id}: no answer`;
  if (probe.expect === null) {
    if (answer.refused) return `${probe.id}: refused (${answer.code ?? 'no code'})`;
    const wrongMode = probe.expectMode !== undefined && answer.mode !== probe.expectMode;
    return wrongMode ? `${probe.id}: mode ${answer.mode ?? 'none'}, expected ${probe.expectMode}` : null;
  }
  if (!answer.refused) return `${probe.id}: allowed, expected ${probe.expect}`;
  return answer.code === probe.expect ? null : `${probe.id}: code ${answer.code ?? 'none'}, expected ${probe.expect}`;
}

/** A feature that only means something on top of another one. */
const FEATURE_NEEDS = { 'changes.batch': ['changes.operations'] };

/** @param {unknown} parsed */
function catalogMethods(parsed) {
  const facades = isRecord(parsed) && Array.isArray(parsed.facades) ? parsed.facades : [];
  return new Set(facades.filter((row) => isRecord(row) && typeof row.method === 'string').map((row) => row.method));
}

/**
 * @param {string} feature
 * @param {{ catalog: { parsed: unknown }, contracts: ContractSnapshot }} snapshot
 */
function featureCase(feature, snapshot) {
  const id = `contracts.${feature}`;
  if (!snapshot.contracts.declared.includes(feature)) {
    return conformanceCase(id, true, 'not listed in hostFeatures: not tested');
  }
  const response = snapshot.contracts.answers[feature];
  if (!response || response.status !== 200) {
    return conformanceCase(id, false, `POST ${CONTRACT_PROBE_PATH} status=${response ? response.status : 'none'}`);
  }
  const listed = catalogMethods(snapshot.catalog.parsed);
  const missing = HOST_FEATURE_METHODS[feature].filter((method) => !listed.has(method));
  const answers = answersOf(response);
  const probes = contractProbesFor(feature);
  const problems = [
    ...missing.map((method) => `${method} is not in the catalog`),
    ...(FEATURE_NEEDS[feature] ?? []).filter((need) => !snapshot.contracts.declared.includes(need)).map((need) => `${feature} needs ${need} in hostFeatures`),
    ...probes.flatMap((probe) => probeProblem(probe, answers.get(probe.id)) ?? []),
  ];
  return conformanceCase(id, problems.length === 0, problems.length === 0 ? `${probes.length} probes` : problems.join('; '));
}

/**
 * One case per known host feature. A feature the host does not list passes untested, so a
 * host API 1 host that has not taken the feature on still conforms. An id this kit version
 * does not know is named in the detail of `contracts.features`: nothing tests it.
 * @param {{ catalog: { status: number, parsed: unknown }, contracts: ContractSnapshot }} snapshot
 */
export function contractCases(snapshot) {
  const { declared, anonymous } = snapshot.contracts;
  const unknown = unknownHostFeaturesOf(snapshot.catalog.parsed);
  const untested = unknown.length > 0 ? `; not known to this kit version and not tested: ${unknown.join(', ')}` : '';
  const listed = isRecord(snapshot.catalog.parsed) ? snapshot.catalog.parsed.hostFeatures : undefined;
  const wellFormed = listed === undefined || (Array.isArray(listed) && listed.every((item) => typeof item === 'string'));
  const closed = anonymous === null || anonymous.status === 401 || anonymous.status === 403;
  return [
    conformanceCase(
      'contracts.features',
      wellFormed,
      wellFormed ? `hostFeatures: ${declared.join(', ') || 'none'}${untested}` : 'catalog hostFeatures must be a list of strings'
    ),
    conformanceCase(
      'contracts.anonymous',
      closed,
      anonymous === null
        ? 'no feature listed: the probe endpoint is not called'
        : `POST ${CONTRACT_PROBE_PATH} without a token status=${anonymous.status}`
    ),
    ...HOST_FEATURE_IDS.map((feature) => featureCase(feature, snapshot)),
  ];
}
