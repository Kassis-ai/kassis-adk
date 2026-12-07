import { contractSymbols } from './contractSymbols.mjs';
import { conformanceCase } from './result.mjs';

/**
 * @param {{ modules: Record<string, { status: number, text: string }> }} snapshot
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
          served ? `${symbol.module} serves the module for ${symbol.name}` : `${symbol.module} status=${loaded ? loaded.status : 'missing'}`
        );
      }
      const present = served && new RegExp(`\\b${symbol.name}\\b`).test(loaded.text);
      return conformanceCase(
        `${area}.${symbol.name}`,
        present,
        present ? `${symbol.name} is exported by ${symbol.module}` : `${symbol.module} does not export ${symbol.name}`
      );
    });
}
