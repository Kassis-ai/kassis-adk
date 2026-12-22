import { approvalContractCases } from './approvals/cases.mjs';
import { contractCases } from './contributions/cases.mjs';
import { hostApiCases } from './cases/hostApi.mjs';
import { importMapCases } from './cases/importMap.mjs';
import { isolationCases } from './isolation/cases.mjs';
import { platformCases } from './cases/platform.mjs';
import { eventAreaCases } from './events/cases.mjs';
import { jobAreaCases } from './jobs/cases.mjs';
import { mcpAreaCases } from './mcp/cases.mjs';
import { permissionAreaCases } from './permissions/cases.mjs';
import { routeAreaCases } from './routes/cases.mjs';
import { loadHostSnapshot } from './snapshot.mjs';
import { tableAreaCases } from './tables/cases.mjs';
import { uiRegistrationCases } from './ui-registration/cases.mjs';

/**
 * @typedef {object} HostConformanceOptions
 * @property {string} baseUrl
 * @property {string} token
 */

/**
 * @typedef {object} HostConformanceCase
 * @property {string} id
 * @property {'ok' | 'fail'} status
 * @property {string} detail
 */

/**
 * @typedef {object} HostConformanceReport
 * @property {boolean} ok
 * @property {HostConformanceCase[]} cases
 */

/**
 * Executable checks against a running Kassis host.
 * @param {HostConformanceOptions} options
 * @returns {Promise<HostConformanceReport>}
 */
export async function runHostConformance(options) {
  const baseUrl = typeof options.baseUrl === 'string' ? options.baseUrl.trim() : '';
  const token = typeof options.token === 'string' ? options.token.trim() : '';
  if (!baseUrl || !token) {
    return {
      ok: false,
      cases: [
        {
          id: 'host-conformance',
          status: 'fail',
          detail: 'baseUrl and token are required',
        },
      ],
    };
  }
  const snapshot = await loadHostSnapshot(baseUrl, token);
  const cases = [
    ...hostApiCases(snapshot),
    ...importMapCases(snapshot),
    ...platformCases(snapshot),
    ...routeAreaCases(snapshot),
    ...mcpAreaCases(snapshot),
    ...eventAreaCases(snapshot),
    ...permissionAreaCases(snapshot),
    ...jobAreaCases(snapshot),
    ...tableAreaCases(snapshot),
    ...uiRegistrationCases(snapshot),
    ...isolationCases(snapshot),
    ...approvalContractCases(snapshot),
    ...contractCases(snapshot),
  ];
  return { ok: cases.every((row) => row.status === 'ok'), cases };
}
