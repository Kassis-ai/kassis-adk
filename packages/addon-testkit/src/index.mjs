import fs from 'node:fs';
import path from 'node:path';

export { assertNoHostImports, checkAddonImports } from './checkAddonImports.mjs';
export { checkAddonTierRefusals } from './checkAddonTierRefusals.mjs';

/**
 * @typedef {object} CertifyReport
 * @property {true} ok
 */

/**
 * @param {string} dir
 * @returns {CertifyReport}
 */
export function assertEvidencePack(dir) {
  const certifyPath = path.join(dir, 'certify.json');
  for (const name of ['attestation.json', 'agent-profile.lock.json', 'certify.json']) {
    if (!fs.existsSync(path.join(dir, name))) {
      throw new Error(`Evidence pack is missing ${name}`);
    }
  }
  const certify = JSON.parse(fs.readFileSync(certifyPath, 'utf8'));
  if (certify.ok !== true) {
    throw new Error('Evidence pack certify result is not ok');
  }
  return certify;
}

export { createTestContext } from './createTestContext.mjs';
export { runHostConformance } from './conformance/runHostConformance.mjs';
export { exerciseOutsiders, OUTSIDER_HANDLERS } from './conformance/contributions/outsiders.mjs';
export {
  exerciseChangeBatch,
  exerciseChangeOperation,
  exerciseOutcomeCounts,
  exerciseViewerAnalytics,
  indexRecordTextIssues,
  testCaller,
  testServiceCaller,
} from './conformance/contributions/exercise.mjs';
