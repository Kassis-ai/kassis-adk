import { hostFetch } from '../hostFetch.mjs';
import {
  ISOLATION_LEGACY_MANIFEST,
  ISOLATION_LEGACY_PROBES,
  ISOLATION_PROBE_MANIFEST,
  ISOLATION_PROBE_PATH,
  ISOLATION_PROBES,
  isolationProbeRequest,
} from './probes.mjs';

/**
 * Two probe runs (declared manifest, manifest without hostServices) and one without a token.
 * @param {string} baseUrl
 * @param {string} token
 */
export async function loadIsolationSnapshot(baseUrl, token) {
  const declaredBody = isolationProbeRequest(ISOLATION_PROBE_MANIFEST, ISOLATION_PROBES);
  const legacyBody = isolationProbeRequest(ISOLATION_LEGACY_MANIFEST, ISOLATION_LEGACY_PROBES);
  const post = { method: 'POST' };
  return {
    declared: await hostFetch(baseUrl, ISOLATION_PROBE_PATH, { ...post, token, body: declaredBody }),
    legacy: await hostFetch(baseUrl, ISOLATION_PROBE_PATH, { ...post, token, body: legacyBody }),
    anonymous: await hostFetch(baseUrl, ISOLATION_PROBE_PATH, { ...post, body: declaredBody }),
  };
}
