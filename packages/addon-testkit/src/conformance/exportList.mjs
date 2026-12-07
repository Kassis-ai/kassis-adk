import { initSync, parse } from 'es-module-lexer';

initSync();

/**
 * Named exports of one module. `export * from` is not expanded.
 * @param {string} source
 * @returns {string[]}
 */
export function namedExports(source) {
  const parsed = parseSource(source);
  if (!parsed) return [];
  /** @type {string[]} */
  const names = [];
  for (const exp of parsed[1]) {
    if (exp.n && exp.n !== 'default') names.push(exp.n);
  }
  return names;
}

/**
 * Specifiers of `export * from`. `export * as name` stays a named export.
 * @param {string} source
 * @returns {string[]}
 */
export function starExportSpecifiers(source) {
  const parsed = parseSource(source);
  if (!parsed) return [];
  /** @type {string[]} */
  const specs = [];
  for (const item of parsed[0]) {
    if (typeof item.n !== 'string' || item.ss < 0 || item.se < item.ss) continue;
    const statement = source.slice(item.ss, item.se);
    // Minifiers drop the space: export*from"./chunk.js"
    if (/^export\s*\*\s*from\s*['"]/.test(statement)) specs.push(item.n);
  }
  return specs;
}

/**
 * @param {string} source
 * @returns {ReturnType<typeof parse> | null}
 */
function parseSource(source) {
  try {
    return parse(source);
  } catch {
    return null;
  }
}
