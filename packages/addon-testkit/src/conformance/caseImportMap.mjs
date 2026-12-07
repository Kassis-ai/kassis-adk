/**
 * Every name in browser-externals.json must resolve to the same URL in the
 * host page import map. The kit list and the host map stay one list.
 */
import { passCase, failCase } from './caseResult.mjs';
import { loadBrowserExternals } from './browserExternals.mjs';
import { clip, hostRequest, readJsonObject, stringRecord } from './hostClient.mjs';

export const IMPORT_MAP_CASE_ID = 'import-map';
const IMPORT_MAP_TAG = /<script\s+type=["']importmap["']>([\s\S]*?)<\/script>/;

/**
 * @param {string} html
 * @returns {Readonly<Record<string, string>> | null}
 */
function importMapFromHtml(html) {
  const match = IMPORT_MAP_TAG.exec(html);
  if (!match?.[1]) return null;
  const document = readJsonObject(match[1]);
  if (!document) return null;
  const imports = document.imports;
  if (typeof imports !== 'object' || imports === null || Array.isArray(imports)) return null;
  return stringRecord(imports);
}

/**
 * @param {Readonly<Record<string, string>>} expected
 * @param {Readonly<Record<string, string>>} actual
 * @returns {string[]}
 */
function mismatches(expected, actual) {
  return Object.keys(expected)
    .sort()
    .filter((name) => actual[name] !== expected[name]);
}

/**
 * @param {import('./hostClient.mjs').HostConformanceContext} ctx
 * @returns {Promise<import('./hostConformance.d.ts').HostCaseResult>}
 */
export async function hostImportMap(ctx) {
  const expected = ctx.externals ?? loadBrowserExternals();
  if (!expected || Object.keys(expected).length === 0) {
    return failCase(IMPORT_MAP_CASE_ID, 'browser-externals.json could not be read');
  }
  const reply = await hostRequest(ctx, {
    method: 'GET',
    path: '/',
    useToken: false,
    accept: 'text/html',
  });
  if (reply.status === 0) return failCase(IMPORT_MAP_CASE_ID, clip(reply.text));
  const actual = reply.status === 200 ? importMapFromHtml(reply.text) : null;
  if (!actual) {
    return failCase(
      IMPORT_MAP_CASE_ID,
      `GET / status=${reply.status} did not include an import map. body=${clip(reply.text)}`
    );
  }
  const missing = mismatches(expected, actual);
  if (missing.length > 0) {
    return failCase(
      IMPORT_MAP_CASE_ID,
      `import map does not resolve ${missing.join(', ')}`
    );
  }
  return passCase(
    IMPORT_MAP_CASE_ID,
    `import map resolves ${Object.keys(expected).length} browser external names`
  );
}
