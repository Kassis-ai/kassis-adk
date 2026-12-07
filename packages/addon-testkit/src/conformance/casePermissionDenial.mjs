/**
 * One permission denial. The catalog requires a signed-in system.admin.
 * Live lab L9 expects 401 or 403 when the gate permission is missing.
 * This call sends no token, even when the harness was given one.
 */
import { passCase, failCase } from './caseResult.mjs';
import { clip, hostRequest } from './hostClient.mjs';

export const PERMISSION_DENIAL_ID = 'permission-denial';
const CATALOG_PATH = '/api/v1/adk/catalog';

/**
 * @param {import('./hostClient.mjs').HostConformanceContext} ctx
 * @returns {Promise<import('./hostConformance.d.ts').HostCaseResult>}
 */
export async function hostPermissionDenial(ctx) {
  const reply = await hostRequest(ctx, { method: 'GET', path: CATALOG_PATH, useToken: false });
  if (reply.status === 0) return failCase(PERMISSION_DENIAL_ID, clip(reply.text));
  if (reply.status === 401 || reply.status === 403) {
    return passCase(PERMISSION_DENIAL_ID, `GET ${CATALOG_PATH} without a token returned ${reply.status}`);
  }
  return failCase(
    PERMISSION_DENIAL_ID,
    `GET ${CATALOG_PATH} without a token returned ${reply.status}, expected 401 or 403`
  );
}
