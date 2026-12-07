/**
 * Reads browser-externals.json from the installed addon-sdk package, then from
 * the sibling package in this repo. The names are not copied into a second list.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stringRecord } from './hostClient.mjs';

const require = createRequire(import.meta.url);
const RELATIVE_FILE = '../../../addon-sdk/browser-externals.json';

/**
 * @param {object | string | number | boolean | null} value
 * @returns {Readonly<Record<string, string>> | null}
 */
function asStringRecord(value) {
  if (typeof value !== 'object' || value === null) return null;
  return stringRecord(/** @type {import('./hostClient.mjs').JsonValue} */ (value));
}

/**
 * @returns {Readonly<Record<string, string>> | null}
 */
function readPackageExport() {
  try {
    return asStringRecord(require('@kassis/addon-sdk/browser-externals.json'));
  } catch (error) {
    if (error instanceof Error) return null;
    return null;
  }
}

/**
 * @returns {Readonly<Record<string, string>> | null}
 */
function readRelativeFile() {
  const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), RELATIVE_FILE);
  if (!fs.existsSync(file)) return null;
  try {
    return asStringRecord(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof Error) return null;
    return null;
  }
}

/**
 * @returns {Readonly<Record<string, string>> | null}
 */
export function loadBrowserExternals() {
  return readPackageExport() ?? readRelativeFile();
}
