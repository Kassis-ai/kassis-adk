import { conformanceCase } from '../result.mjs';

const REQUIRED_METHODS = [
  'ctx.extend.registerApprovable',
  'ctx.core.approvals.guard',
  'ctx.core.approvals.registerApplier',
];

/** Catalog method names the engine-only contract leaves out. */
const REMOVED_METHODS = [
  'ctx.core.approvals.isEnforced',
  'holdIfCutOver',
  'gateLegacyApproval',
  'approvals.cutover',
  'fromEngine',
];

/**
 * @param {{ catalog: { status: number, parsed: unknown } }} snapshot
 * @returns {import('../result.mjs').ConformanceCase[]}
 */
export function approvalContractCases(snapshot) {
  const body = snapshot.catalog.parsed;
  const facades =
    body && typeof body === 'object' && Array.isArray(body.facades) ? body.facades : [];
  const methods = facades
    .filter((row) => row && typeof row === 'object' && typeof row.method === 'string')
    .map((row) => row.method);
  const missing = REQUIRED_METHODS.filter((method) => !methods.includes(method));
  const present = REMOVED_METHODS.filter((token) => methods.some((method) => method.includes(token)));
  const listed = snapshot.catalog.status === 200;
  return [
    conformanceCase(
      'approvals.register',
      listed && missing.length === 0,
      missing.length === 0
        ? 'approvable registration methods are in the catalog'
        : `missing ${missing.join(', ') || 'catalog'}`
    ),
    conformanceCase(
      'approvals.engine-only',
      listed && present.length === 0,
      present.length === 0
        ? 'catalog has no cutover or legacy apply method'
        : `still listed: ${present.join(', ')}`
    ),
  ];
}
