/**
 * Manifest hostApi `^1.0.0` (the reference addon and the scaffold) is accepted
 * by the version GET /api/v1/adk/version returns. Live lab L1 reads that field.
 */
import { passCase, failCase } from './caseResult.mjs';
import { readHostApiVersion } from './hostClient.mjs';
import { hostApiRangeAccepts, parseHostApiVersion } from './hostApiRange.mjs';

export const HOST_API_ACCEPT_ID = 'host-api-accept';
const ACCEPTED_RANGE = '^1.0.0';

/**
 * @param {import('./hostClient.mjs').HostConformanceContext} ctx
 * @returns {Promise<import('./hostConformance.d.ts').HostCaseResult>}
 */
export async function hostApiAccept(ctx) {
  const version = await readHostApiVersion(ctx);
  if (!version.hostApi) return failCase(HOST_API_ACCEPT_ID, version.detail || 'hostApi missing');
  if (!parseHostApiVersion(version.hostApi)) {
    return failCase(HOST_API_ACCEPT_ID, `hostApi ${version.hostApi} is not x.y.z`);
  }
  if (!hostApiRangeAccepts(ACCEPTED_RANGE, version.hostApi)) {
    return failCase(
      HOST_API_ACCEPT_ID,
      `host ${version.hostApi} does not accept manifest hostApi ${ACCEPTED_RANGE}`
    );
  }
  return passCase(
    HOST_API_ACCEPT_ID,
    `host ${version.hostApi} accepts manifest hostApi ${ACCEPTED_RANGE}`
  );
}
