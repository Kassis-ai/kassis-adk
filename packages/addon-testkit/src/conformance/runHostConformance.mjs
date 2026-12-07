import { hostApiCases } from './cases/hostApi.mjs';
import { importMapCases } from './cases/importMap.mjs';
import { platformCases } from './cases/platform.mjs';
import { loadHostSnapshot } from './snapshot.mjs';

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
  const cases = [...hostApiCases(snapshot), ...importMapCases(snapshot), ...platformCases(snapshot)];
  return { ok: cases.every((row) => row.status === 'ok'), cases };
}
