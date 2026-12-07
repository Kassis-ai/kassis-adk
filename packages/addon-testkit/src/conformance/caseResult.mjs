/**
 * @typedef {import('./hostConformance.d.ts').HostCaseResult} HostCaseResult
 */

/**
 * @param {string} id
 * @param {string} reason
 * @returns {HostCaseResult}
 */
export function passCase(id, reason) {
  return { id, status: 'pass', reason };
}

/**
 * @param {string} id
 * @param {string} reason
 * @returns {HostCaseResult}
 */
export function failCase(id, reason) {
  return { id, status: 'fail', reason };
}
