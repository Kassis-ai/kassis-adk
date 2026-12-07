import { createRequire } from 'node:module';

import { conformanceCase } from './result.mjs';

const require = createRequire(import.meta.url);

/** @returns {string[]} */
export function facadeMethods(prefix) {
  const matrix = require('@kassis/addon-sdk/tier-matrix.json');
  return matrix.methods
    .map((row) => row.method)
    .filter((method) => typeof method === 'string' && method.startsWith(prefix))
    .sort();
}

/**
 * @param {{ catalog: { status: number, parsed: unknown } }} snapshot
 * @param {string} prefix
 * @param {string} id
 */
export function facadeMethodCase(snapshot, prefix, id) {
  const expected = facadeMethods(prefix);
  const body = snapshot.catalog.parsed;
  const facades =
    body && typeof body === 'object' && Array.isArray(body.facades) ? body.facades : [];
  const present = new Set(
    facades
      .filter((row) => row && typeof row === 'object' && typeof row.method === 'string')
      .map((row) => row.method)
  );
  const missing = expected.filter((method) => !present.has(method));
  return conformanceCase(
    id,
    snapshot.catalog.status === 200 && missing.length === 0 && expected.length > 0,
    missing.length === 0
      ? `${expected.length} ${prefix} methods are in the catalog`
      : `missing ${missing.join(', ') || 'catalog'}`
  );
}
