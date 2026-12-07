/**
 * One addon route the host mounts without a lab install:
 * GET /api/v1/addons/ui-catalog returns the runtime UI list.
 */
import { passCase, failCase } from './caseResult.mjs';
import { clip, hostRequest } from './hostClient.mjs';

export const ROUTE_CASE_ID = 'route';
const ROUTE_PATH = '/api/v1/addons/ui-catalog';

/**
 * @param {import('./hostClient.mjs').HostConformanceContext} ctx
 * @returns {Promise<import('./hostConformance.d.ts').HostCaseResult>}
 */
export async function hostRoute(ctx) {
  const reply = await hostRequest(ctx, { method: 'GET', path: ROUTE_PATH, useToken: false });
  if (reply.status === 0) return failCase(ROUTE_CASE_ID, clip(reply.text));
  const addons = reply.json ? reply.json.addons : null;
  if (reply.status !== 200 || !Array.isArray(addons)) {
    return failCase(ROUTE_CASE_ID, `GET ${ROUTE_PATH} status=${reply.status} body=${clip(reply.text)}`);
  }
  return passCase(ROUTE_CASE_ID, `GET ${ROUTE_PATH} returned ${addons.length} addon UI entries`);
}
