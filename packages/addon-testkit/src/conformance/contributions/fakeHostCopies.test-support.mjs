/**
 * Test support, not published. How a host reads `database.recordCopies` when it loads an
 * addon: it validates the manifest and takes a copy into its register only when no finding
 * names it.
 */
import { manifestRecordCopies, validateManifestV2 } from '@kassis/addon-sdk';

import { CONTRACT_PROBE_MANIFEST } from './probeManifest.mjs';

/**
 * @param {unknown} database the `database` block the probe carries
 * @param {{ anyCopyStore?: boolean, incompleteCopies?: boolean }} options
 * @returns {string | null}
 */
export function decideRecordCopy(database, options) {
  const manifest = { ...CONTRACT_PROBE_MANIFEST, database };
  const skipped = [...(options.anyCopyStore ? ['KADK-323'] : []), ...(options.incompleteCopies ? ['KADK-324'] : [])];
  const finding = validateManifestV2(manifest).issues.find(
    (issue) => issue.path.startsWith('database.recordCopies') && !skipped.includes(issue.code)
  );
  if (finding) return finding.code;
  return skipped.length > 0 || manifestRecordCopies(manifest).length === 1 ? null : 'KADK-101';
}
