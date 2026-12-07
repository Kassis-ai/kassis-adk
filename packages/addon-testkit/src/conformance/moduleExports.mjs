import { namedExports, starExportSpecifiers } from './exportList.mjs';
import { hostFetch } from './hostFetch.mjs';

const MAX_HOPS = 4;

/**
 * Export names published by an import-map module.
 * The production host writes `/host-sdk/<file>.js` as
 * `export * from "/js/runtime-host-<name>-<hash>.js"`. Follow that one hop
 * and read the chunk's export clause. Terser keeps those names; the bodies
 * are minified and are not searched.
 * @param {string} baseUrl
 * @param {string} modulePath
 * @param {string} text
 * @returns {Promise<string[]>}
 */
export async function moduleExportNames(baseUrl, modulePath, text) {
  return collect(baseUrl, modulePath, text, new Set(), 0);
}

/**
 * @param {string} baseUrl
 * @param {string} modulePath
 * @param {string} text
 * @param {Set<string>} seen
 * @param {number} depth
 * @returns {Promise<string[]>}
 */
async function collect(baseUrl, modulePath, text, seen, depth) {
  const names = new Set(namedExports(text));
  if (depth >= MAX_HOPS) return [...names];
  for (const spec of starExportSpecifiers(text)) {
    const next = resolveSpecifier(modulePath, spec);
    if (!next || seen.has(next)) continue;
    seen.add(next);
    const loaded = await hostFetch(baseUrl, next);
    if (loaded.status < 200 || loaded.status >= 300) continue;
    const nested = await collect(baseUrl, next, loaded.text, seen, depth + 1);
    for (const name of nested) names.add(name);
  }
  return [...names];
}

/**
 * @param {string} fromPath
 * @param {string} spec
 * @returns {string}
 */
function resolveSpecifier(fromPath, spec) {
  if (spec.startsWith('/')) return spec.split('?')[0] ?? '';
  if (!spec.startsWith('./') && !spec.startsWith('../')) return '';
  const base = fromPath.startsWith('/') ? fromPath : `/${fromPath}`;
  return new URL(spec, `http://host${base}`).pathname;
}
