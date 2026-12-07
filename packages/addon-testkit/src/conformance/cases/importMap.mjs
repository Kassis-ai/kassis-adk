import { conformanceCase } from '../result.mjs';

/**
 * @param {{ externals: Record<string, string>, importMap: Record<string, string> | null, modules: Record<string, { status: number }> }} snapshot
 */
export function importMapCases(snapshot) {
  const names = Object.keys(snapshot.externals);
  if (!snapshot.importMap) {
    return [conformanceCase('import-map', false, 'GET / did not include an import map')];
  }
  /** @type {string[]} */
  const missing = [];
  /** @type {string[]} */
  const drifted = [];
  /** @type {string[]} */
  const unresolved = [];
  for (const name of names) {
    const expected = snapshot.externals[name];
    const actual = snapshot.importMap[name];
    if (typeof actual !== 'string') {
      missing.push(name);
      continue;
    }
    if (actual !== expected) drifted.push(`${name} -> ${actual}`);
    const loaded = snapshot.modules[name];
    if (!loaded || loaded.status < 200 || loaded.status >= 300) {
      unresolved.push(`${name} status=${loaded ? loaded.status : 'missing'}`);
    }
  }
  const ok = missing.length === 0 && drifted.length === 0 && unresolved.length === 0;
  const detail = ok
    ? `${names.length} import names resolve`
    : [`missing: ${missing.join(', ') || 'none'}`, `drift: ${drifted.join(', ') || 'none'}`, `unresolved: ${unresolved.join(', ') || 'none'}`].join('; ');
  return [conformanceCase('import-map', ok, detail)];
}
