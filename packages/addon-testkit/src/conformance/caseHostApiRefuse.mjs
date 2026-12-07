/**
 * Manifest hostApi `^9.0.0` is the range live lab L14 deploys and the host
 * refuses. This case checks that refusal against the advertised hostApi,
 * without packing a zip or generating a key.
 */
import { passCase, failCase } from './caseResult.mjs';
import { readHostApiVersion } from './hostClient.mjs';
import { hostApiRangeAccepts, parseHostApiVersion } from './hostApiRange.mjs';

export const HOST_API_REFUSE_ID = 'host-api-refuse';
const REFUSED_RANGE = '^9.0.0';

/**
 * @param {import('./hostClient.mjs').HostConformanceContext} ctx
 * @returns {Promise<import('./hostConformance.d.ts').HostCaseResult>}
 */
export async function hostApiRefuse(ctx) {
  const version = await readHostApiVersion(ctx);
  if (!version.hostApi) return failCase(HOST_API_REFUSE_ID, version.detail || 'hostApi missing');
  if (!parseHostApiVersion(version.hostApi)) {
    return failCase(HOST_API_REFUSE_ID, `hostApi ${version.hostApi} is not x.y.z`);
  }
  if (hostApiRangeAccepts(REFUSED_RANGE, version.hostApi)) {
    return failCase(
      HOST_API_REFUSE_ID,
      `host ${version.hostApi} would accept manifest hostApi ${REFUSED_RANGE}`
    );
  }
  return passCase(
    HOST_API_REFUSE_ID,
    `host ${version.hostApi} refuses manifest hostApi ${REFUSED_RANGE}`
  );
}
