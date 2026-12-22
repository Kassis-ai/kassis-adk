import { hostFeaturesOf } from '@kassis/addon-sdk';

import { hostFetch } from '../hostFetch.mjs';
import { CONTRACT_PROBE_PATH, contractProbeRequest } from './probes.mjs';

/**
 * One probe run per feature the host lists, and one without a token. A host that lists no
 * feature is not called at all.
 * @param {string} baseUrl
 * @param {string} token
 * @param {{ parsed: unknown }} catalog
 */
export async function loadContractSnapshot(baseUrl, token, catalog) {
  const declared = hostFeaturesOf(catalog.parsed);
  /** @type {Record<string, { status: number, parsed: unknown }>} */
  const answers = {};
  for (const feature of declared) {
    const body = contractProbeRequest(feature);
    answers[feature] = await hostFetch(baseUrl, CONTRACT_PROBE_PATH, { method: 'POST', token, body });
  }
  const first = declared[0];
  const anonymous = first
    ? await hostFetch(baseUrl, CONTRACT_PROBE_PATH, { method: 'POST', body: contractProbeRequest(first) })
    : null;
  return { declared, answers, anonymous };
}
