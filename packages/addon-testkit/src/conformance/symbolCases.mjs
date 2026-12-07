import { contractSymbols } from './contractSymbols.mjs';
import { conformanceCase } from './result.mjs';

/**
 * Runtime names come from the import-map module's export list, not a text search.
 * Kassis production (vite `minify: 'terser'`) writes `/host-sdk/<file>.js` as
 * `export * from "/js/runtime-host-<name>-<hash>.js"`. The shim has no names.
 * The hashed chunk is minified; `preserveEntrySignatures: 'exports-only'` and
 * terser module mode keep the export clause and shorten the bodies. Searching
 * the shim misses every name. Searching the chunk can match a string or comment.
 * @param {{ modules: Record<string, { status: number, text: string, exports?: string[] }> }} snapshot
 * @param {string} area
 */
export function symbolCases(snapshot, area) {
  return contractSymbols()
    .filter((symbol) => symbol.area === area)
    .map((symbol) => {
      const loaded = snapshot.modules[symbol.module];
      const served = Boolean(loaded && loaded.status >= 200 && loaded.status < 300);
      if (!symbol.runtime) {
        return conformanceCase(
          `${area}.${symbol.name}`,
          served,
          served
            ? `${symbol.module} serves the module for ${symbol.name}`
            : `${symbol.module} status=${loaded ? loaded.status : 'missing'}`
        );
      }
      const exported = new Set(Array.isArray(loaded?.exports) ? loaded.exports : []);
      const present = served && exported.has(symbol.name);
      return conformanceCase(
        `${area}.${symbol.name}`,
        present,
        present
          ? `${symbol.name} is in the ${symbol.module} export list`
          : `${symbol.module} export list does not include ${symbol.name}`
      );
    });
}
