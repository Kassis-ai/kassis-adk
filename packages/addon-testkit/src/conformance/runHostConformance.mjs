/**
 * Runs every host conformance case. A failed case is recorded and the rest
 * still run. exitCode is 1 when any case failed.
 */
import { hostApiAccept, HOST_API_ACCEPT_ID } from './caseHostApiAccept.mjs';
import { hostApiRefuse, HOST_API_REFUSE_ID } from './caseHostApiRefuse.mjs';
import { hostRoute, ROUTE_CASE_ID } from './caseRoute.mjs';
import { hostMcpTool, MCP_TOOL_CASE_ID } from './caseMcpTool.mjs';
import { hostEvent, EVENT_CASE_ID } from './caseEvent.mjs';
import { hostPermissionDenial, PERMISSION_DENIAL_ID } from './casePermissionDenial.mjs';
import { hostImportMap, IMPORT_MAP_CASE_ID } from './caseImportMap.mjs';
import { defaultHostFetch } from './hostClient.mjs';

/** @typedef {import('./hostClient.mjs').HostConformanceContext} HostConformanceContext */
/** @typedef {import('./hostConformance.d.ts').HostCaseResult} HostCaseResult */
/** @typedef {import('./hostConformance.d.ts').HostConformanceOptions} HostConformanceOptions */
/** @typedef {import('./hostConformance.d.ts').HostConformanceResult} HostConformanceResult */

/**
 * @typedef {(ctx: HostConformanceContext) => Promise<HostCaseResult>} HostCaseFn
 */

/** @type {ReadonlyArray<readonly [string, HostCaseFn]>} */
const CASES = [
  [HOST_API_ACCEPT_ID, hostApiAccept],
  [HOST_API_REFUSE_ID, hostApiRefuse],
  [ROUTE_CASE_ID, hostRoute],
  [MCP_TOOL_CASE_ID, hostMcpTool],
  [EVENT_CASE_ID, hostEvent],
  [PERMISSION_DENIAL_ID, hostPermissionDenial],
  [IMPORT_MAP_CASE_ID, hostImportMap],
];

/**
 * @param {string} id
 * @param {string} reason
 * @returns {HostCaseResult}
 */
function failed(id, reason) {
  return { id, status: 'fail', reason };
}

/**
 * @param {HostConformanceOptions} options
 * @returns {HostConformanceContext}
 */
function contextFrom(options) {
  const baseUrl = options.baseUrl.endsWith('/') ? options.baseUrl.slice(0, -1) : options.baseUrl;
  return {
    baseUrl,
    token: options.token,
    fetchImpl: options.fetchImpl ?? defaultHostFetch,
    externals: options.externals ?? null,
  };
}

/**
 * @param {HostConformanceOptions} options
 * @returns {Promise<HostConformanceResult>}
 */
export async function runHostConformance(options) {
  const baseUrl = typeof options.baseUrl === 'string' ? options.baseUrl.trim() : '';
  const token = typeof options.token === 'string' ? options.token : '';
  if (!baseUrl) {
    return {
      ok: false,
      exitCode: 1,
      cases: CASES.map(([id]) => failed(id, 'baseUrl is required')),
    };
  }
  const ctx = contextFrom({ ...options, baseUrl, token });
  /** @type {HostCaseResult[]} */
  const cases = [];
  for (const [id, run] of CASES) {
    try {
      cases.push(await run(ctx));
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'case failed';
      cases.push(failed(id, reason));
    }
  }
  const ok = cases.length === CASES.length && cases.every((item) => item.status === 'pass');
  return { ok, exitCode: ok ? 0 : 1, cases };
}
