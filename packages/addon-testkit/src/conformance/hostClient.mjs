/**
 * HTTP calls for host conformance. A failed response is a reply the case records.
 * It is not an exception that skips the remaining cases.
 */

/**
 * @typedef {string | number | boolean | null | JsonValue[] | JsonObject} JsonValue
 * @typedef {{ [key: string]: JsonValue }} JsonObject
 * @typedef {import('./hostConformance.d.ts').HostFetch} HostFetch
 * @typedef {import('./hostConformance.d.ts').HostFetchInit} HostFetchInit
 * @typedef {object} HostConformanceContext
 * @property {string} baseUrl
 * @property {string} token
 * @property {HostFetch} fetchImpl
 * @property {Readonly<Record<string, string>> | null} externals
 * @typedef {object} HostCall
 * @property {string} method
 * @property {string} path
 * @property {boolean} useToken
 * @property {JsonObject | null} [jsonBody]
 * @property {string} [accept]
 * @typedef {object} HostReply
 * @property {number} status
 * @property {string} text
 * @property {JsonObject | null} json
 */

/**
 * @param {string} text
 * @param {number} [max]
 * @returns {string}
 */
export function clip(text, max = 240) {
  const value = text.replace(/\s+/g, ' ').trim();
  return value.length <= max ? value : `${value.slice(0, max)}…`;
}

/**
 * @param {string} baseUrl
 * @param {string} urlPath
 * @returns {string}
 */
export function joinUrl(baseUrl, urlPath) {
  const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const suffix = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
  return `${base}${suffix}`;
}

/**
 * @param {JsonValue} value
 * @returns {value is JsonObject}
 */
function isJsonObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {JsonValue} value
 * @returns {boolean}
 */
function isJsonValue(value) {
  if (value === null) return true;
  const kind = typeof value;
  if (kind === 'string' || kind === 'number' || kind === 'boolean') return true;
  if (Array.isArray(value)) return value.every(isJsonValue);
  if (isJsonObject(value)) return Object.values(value).every(isJsonValue);
  return false;
}

/**
 * @param {string} text
 * @returns {JsonValue | null}
 */
function parseJsonValue(text) {
  if (!text) return null;
  try {
    const parsed = JSON.parse(text);
    if (!isJsonValue(parsed)) return null;
    return parsed;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

/**
 * @param {string} text
 * @returns {JsonObject | null}
 */
export function readJsonObject(text) {
  const value = parseJsonValue(text);
  return value !== null && isJsonObject(value) ? value : null;
}

/**
 * @param {JsonValue} value
 * @returns {Readonly<Record<string, string>> | null}
 */
export function stringRecord(value) {
  if (!isJsonObject(value)) return null;
  /** @type {Record<string, string>} */
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item !== 'string') return null;
    out[key] = item;
  }
  return out;
}

/**
 * @param {string} input
 * @param {HostFetchInit} init
 * @returns {Promise<{ status: number, text: () => Promise<string> }>}
 */
async function globalHostFetch(input, init) {
  const response = await fetch(input, {
    method: init.method,
    headers: { ...init.headers },
    body: init.body ?? undefined,
  });
  return { status: response.status, text: () => response.text() };
}

/** @type {HostFetch} */
export const defaultHostFetch = globalHostFetch;

/**
 * @param {HostConformanceContext} ctx
 * @param {HostCall} call
 * @returns {Promise<HostReply>}
 */
export async function hostRequest(ctx, call) {
  /** @type {Record<string, string>} */
  const headers = {
    Accept: call.accept ?? 'application/json',
    Origin: ctx.baseUrl,
  };
  if (call.useToken) {
    if (!ctx.token) return { status: 0, text: 'token is required', json: null };
    headers.Authorization = `Bearer ${ctx.token}`;
  }
  /** @type {string | null} */
  let body = null;
  if (call.jsonBody) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(call.jsonBody);
  }
  try {
    const response = await ctx.fetchImpl(joinUrl(ctx.baseUrl, call.path), {
      method: call.method,
      headers,
      body,
    });
    const text = await response.text();
    return { status: response.status, text, json: readJsonObject(text) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'request failed';
    return { status: 0, text: reason, json: null };
  }
}

/**
 * GET /api/v1/adk/version. The live lab L1 check: 200 and a hostApi string.
 * @param {HostConformanceContext} ctx
 * @returns {Promise<{ hostApi: string, detail: string }>}
 */
export async function readHostApiVersion(ctx) {
  const reply = await hostRequest(ctx, {
    method: 'GET',
    path: '/api/v1/adk/version',
    useToken: false,
  });
  if (reply.status === 0) return { hostApi: '', detail: clip(reply.text) };
  const hostApi = reply.json && typeof reply.json.hostApi === 'string' ? reply.json.hostApi : '';
  if (reply.status !== 200 || !hostApi) {
    return { hostApi: '', detail: `status=${reply.status} body=${clip(reply.text)}` };
  }
  return { hostApi, detail: '' };
}
