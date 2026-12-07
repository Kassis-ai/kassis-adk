/**
 * One event. GET /api/v1/adk/catalog (system.admin) lists event names and
 * schemas the host loaded. A published event has a name and a schema object,
 * the same rule the reference addon declares for message.approved.
 */
import { passCase, failCase } from './caseResult.mjs';
import { clip, hostRequest } from './hostClient.mjs';

export const EVENT_CASE_ID = 'event';
const CATALOG_PATH = '/api/v1/adk/catalog';

/**
 * @param {import('./hostClient.mjs').JsonValue} value
 * @returns {{ name: string } | null}
 */
function catalogEvent(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const name = value.name;
  const schema = value.schema;
  if (typeof name !== 'string' || name.length === 0) return null;
  if (typeof schema !== 'object' || schema === null || Array.isArray(schema)) return null;
  return { name };
}

/**
 * @param {import('./hostClient.mjs').JsonObject | null} json
 * @returns {string}
 */
function firstEventName(json) {
  const events = json ? json.events : null;
  if (!Array.isArray(events)) return '';
  for (const item of events) {
    const event = catalogEvent(item);
    if (event) return event.name;
  }
  return '';
}

/**
 * @param {import('./hostClient.mjs').HostConformanceContext} ctx
 * @returns {Promise<import('./hostConformance.d.ts').HostCaseResult>}
 */
export async function hostEvent(ctx) {
  const reply = await hostRequest(ctx, { method: 'GET', path: CATALOG_PATH, useToken: true });
  if (reply.status === 0) return failCase(EVENT_CASE_ID, clip(reply.text));
  const name = reply.status === 200 ? firstEventName(reply.json) : '';
  if (!name) {
    return failCase(
      EVENT_CASE_ID,
      `GET ${CATALOG_PATH} status=${reply.status} body=${clip(reply.text)}. The token needs system.admin.`
    );
  }
  return passCase(EVENT_CASE_ID, `catalog event ${name} has a schema`);
}
