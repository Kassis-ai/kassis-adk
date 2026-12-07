/**
 * @typedef {'ok' | 'fail'} ConformanceStatus
 */

/**
 * @typedef {object} ConformanceCase
 * @property {string} id
 * @property {ConformanceStatus} status
 * @property {string} detail
 */

/**
 * @param {string} id
 * @param {boolean} ok
 * @param {string} detail
 * @returns {ConformanceCase}
 */
export function conformanceCase(id, ok, detail) {
  return { id, status: ok ? 'ok' : 'fail', detail };
}
