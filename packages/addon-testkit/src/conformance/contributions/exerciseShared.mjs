/**
 * Small helpers the offline checks share: a test caller, and the rule that a handler which
 * answers without a signed-in user fails.
 */

export const CODE = /^[a-z][a-z0-9_.-]*$/i;

/** @param {unknown} value */
export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** @param {unknown} value */
export function isText(value) {
  return typeof value === 'string' && value.length > 0;
}

/** @param {unknown} value */
export function isI18nKey(value) {
  return isText(value) && !/\s/.test(String(value));
}

/** A caller as a host builds it, for tests. `kind` is `user` unless set. */
export function testCaller(overrides = {}) {
  return {
    principal: { kind: 'user', userId: 7, email: 'analyst@example.com' },
    permissions: [],
    departmentIds: [],
    jurisdictionCodes: [],
    clearance: null,
    ...overrides,
  };
}

/** The addon's own service principal as a caller: no person asked. */
export function testServiceCaller() {
  return testCaller({ principal: { kind: 'service', userId: null, email: null } });
}

/**
 * True when the call throws or rejects.
 * @param {() => unknown} call
 */
async function refuses(call) {
  try {
    await call();
    return false;
  } catch {
    return true;
  }
}

/**
 * @param {(caller: unknown) => unknown} call
 * @param {string} name
 * @returns {Promise<string[]>}
 */
export async function callerIssues(call, name) {
  const issues = [];
  if (!(await refuses(() => call(undefined)))) issues.push(`${name} answered without a caller`);
  if (!(await refuses(() => call(testServiceCaller())))) issues.push(`${name} answered a service caller`);
  return issues;
}
