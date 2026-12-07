import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** @returns {Record<string, string>} */
export function browserExternals() {
  const loaded = require('@kassis/addon-sdk/browser-externals.json');
  if (!loaded || typeof loaded !== 'object' || Array.isArray(loaded)) {
    throw new Error('browser-externals.json is not a map');
  }
  /** @type {Record<string, string>} */
  const map = {};
  for (const [name, target] of Object.entries(loaded)) {
    if (typeof target !== 'string') throw new Error(`browser-externals.json ${name} is not a path`);
    map[name] = target;
  }
  return map;
}
