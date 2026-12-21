/**
 * Offline checks of what an addon registers for the search agent: outcome counts, index text,
 * a change operation, and a viewer-scoped analytics contributor. Each `exercise*` function
 * also calls the handler with no caller and with a service caller, and expects a refusal:
 * a handler that answers without a signed-in user fails.
 */

const CODE = /^[a-z][a-z0-9_.-]*$/i;
const KINDS = new Set(['create', 'update', 'delete']);
const PREVIEW_REFUSALS = new Set(['forbidden', 'not_found', 'invalid', 'conflict']);

/** @param {unknown} value */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** @param {unknown} value */
function isText(value) {
  return typeof value === 'string' && value.length > 0;
}

/** @param {unknown} value */
function isI18nKey(value) {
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
async function callerIssues(call, name) {
  const issues = [];
  if (!(await refuses(() => call(undefined)))) issues.push(`${name} answered without a caller`);
  if (!(await refuses(() => call(testServiceCaller())))) issues.push(`${name} answered a service caller`);
  return issues;
}

/**
 * @param {unknown} list
 * @param {string} path
 * @returns {string[]}
 */
function codeListIssues(list, path) {
  if (!Array.isArray(list)) return [`${path} must be a list`];
  return list.flatMap((item, index) => {
    const row = isRecord(item) ? item : {};
    return [
      ...(typeof row.code === 'string' && CODE.test(row.code) ? [] : [`${path}[${index}].code must be a code`]),
      ...(isI18nKey(row.labelKey) ? [] : [`${path}[${index}].labelKey must be an i18n key`]),
    ];
  });
}

/** @param {unknown} contribution */
export function outcomeCountsIssues(contribution) {
  if (!isRecord(contribution)) return ['contribution is required'];
  return [
    ...(isText(contribution.resourceType) ? [] : ['resourceType is required']),
    ...codeListIssues(contribution.outcomes, 'outcomes'),
    ...(contribution.reasons == null ? [] : codeListIssues(contribution.reasons, 'reasons')),
    ...(typeof contribution.count === 'function' ? [] : ['count must be a function']),
  ];
}

/**
 * @param {unknown} result
 * @param {{ outcomes: { code: string }[], reasons?: { code: string }[] }} contribution
 * @param {number} limit
 */
export function outcomeCountsResultIssues(result, contribution, limit) {
  if (!isRecord(result)) return ['result is required'];
  const outcomes = new Set(contribution.outcomes.map((row) => row.code));
  const reasons = new Set((contribution.reasons ?? []).map((row) => row.code));
  const groups = Array.isArray(result.groups) ? result.groups : null;
  if (!groups) return ['groups must be a list'];
  const isCount = (value) => Number.isInteger(value) && value >= 0;
  const issues = groups.flatMap((group, index) => {
    const row = isRecord(group) ? group : {};
    return [
      ...(outcomes.has(row.outcome) ? [] : [`groups[${index}].outcome is not a declared outcome code`]),
      ...(row.reason === null || reasons.has(row.reason) ? [] : [`groups[${index}].reason is not a declared reason code`]),
      ...(isCount(row.count) ? [] : [`groups[${index}].count must be a whole number`]),
    ];
  });
  const sum = groups.reduce((total, group) => total + (isRecord(group) && isCount(group.count) ? group.count : 0), 0);
  if (!isCount(result.total)) issues.push('total must be a whole number');
  else if (result.truncated === true ? result.total < sum : result.total !== sum) issues.push('total does not match the groups');
  if (typeof result.truncated !== 'boolean') issues.push('truncated must be true or false');
  if (groups.length > limit) issues.push(`more than ${limit} groups`);
  return issues;
}

/**
 * @param {object} contribution
 * @param {{ caller?: object, query?: object }} [input]
 */
export async function exerciseOutcomeCounts(contribution, input = {}) {
  const issues = outcomeCountsIssues(contribution);
  if (issues.length > 0) return { ok: false, issues, result: null };
  const query = { limit: 20, ...input.query };
  issues.push(...(await callerIssues((caller) => contribution.count(caller, query), 'count')));
  const result = await contribution.count(input.caller ?? testCaller(), query);
  issues.push(...outcomeCountsResultIssues(result, contribution, query.limit));
  return { ok: issues.length === 0, issues, result };
}

/** @param {unknown} contribution */
export function indexTextIssues(contribution) {
  if (!isRecord(contribution)) return ['contribution is required'];
  return [
    ...(isText(contribution.resourceType) ? [] : ['resourceType is required']),
    ...(typeof contribution.read === 'function' ? [] : ['read must be a function']),
    ...(typeof contribution.listChanged === 'function' ? [] : ['listChanged must be a function']),
  ];
}

/**
 * @param {unknown} record one answer of `read`
 * @param {string} resourceType
 */
export function indexRecordTextIssues(record, resourceType) {
  if (!isRecord(record)) return ['record text is required'];
  const ref = isRecord(record.record) ? record.record : {};
  const passages = Array.isArray(record.passages) ? record.passages : null;
  const keys = (passages ?? []).map((passage) => (isRecord(passage) ? passage.key : undefined));
  const refs = record.alsoRequires == null ? [] : record.alsoRequires;
  return [
    ...(ref.resourceType === resourceType ? [] : [`record.resourceType must be ${resourceType}`]),
    ...(isText(ref.id) ? [] : ['record.id is required']),
    ...(record.status === null || typeof record.status === 'string' ? [] : ['status must be a string or null']),
    ...(isText(record.updatedAt) && !Number.isNaN(Date.parse(String(record.updatedAt))) ? [] : ['updatedAt must be an ISO timestamp']),
    ...(isText(record.contentHash) ? [] : ['contentHash is required']),
    ...(passages ? [] : ['passages must be a list']),
    ...(keys.every(isText) && new Set(keys).size === keys.length ? [] : ['each passage needs its own key']),
    ...((passages ?? []).every((passage) => isRecord(passage) && isText(passage.text)) ? [] : ['each passage needs text']),
    ...(Array.isArray(refs) && refs.every((row) => isRecord(row) && isText(row.resourceType) && isText(row.id))
      ? []
      : ['alsoRequires must list records']),
  ];
}

/** @param {unknown} definition */
export function changeOperationIssues(definition) {
  if (!isRecord(definition)) return ['operation is required'];
  return [
    ...(isText(definition.key) ? [] : ['key is required']),
    ...(isText(definition.resourceType) ? [] : ['resourceType is required']),
    ...(KINDS.has(String(definition.kind)) ? [] : ['kind must be create, update or delete']),
    ...(isI18nKey(definition.labelKey) ? [] : ['labelKey must be an i18n key']),
    ...(isRecord(definition.input) ? [] : ['input must be a JSON Schema']),
    ...(typeof definition.preview === 'function' ? [] : ['preview must be a function']),
    ...(typeof definition.apply === 'function' ? [] : ['apply must be a function']),
  ];
}

/** @param {unknown} preview */
export function changePreviewIssues(preview) {
  if (!isRecord(preview)) return ['preview is required'];
  if (preview.status === 'refused') {
    return PREVIEW_REFUSALS.has(String(preview.reason)) ? [] : ['refused preview needs a known reason'];
  }
  if (preview.status !== 'ready') return ['preview.status must be ready or refused'];
  const change = isRecord(preview.change) ? preview.change : {};
  const changes = Array.isArray(preview.changes) ? preview.changes : null;
  return [
    ...(isText(change.operation) && isRecord(change.args) ? [] : ['preview.change must be the typed operation']),
    ...(isRecord(preview.summary) && isI18nKey(preview.summary.key) ? [] : ['summary.key must be an i18n key']),
    ...(changes ? [] : ['changes must be a list']),
    ...((changes ?? []).every((row) => isRecord(row) && isText(row.field) && isI18nKey(row.labelKey) && 'from' in row && 'to' in row)
      ? []
      : ['each change needs field, labelKey, from and to']),
    ...(Array.isArray(preview.consequences) ? [] : ['consequences must be a list']),
    ...(preview.approval === 'none' || preview.approval === 'held' ? [] : ['approval must be none or held']),
    ...(preview.targetVersion === null || typeof preview.targetVersion === 'string' ? [] : ['targetVersion must be a string or null']),
  ];
}

/**
 * Runs `preview` only. `apply` is called without a caller and with a service caller, never
 * with a user, so nothing is written.
 * @param {object} definition
 * @param {{ target?: object | null, args?: object, caller?: object }} [input]
 */
export async function exerciseChangeOperation(definition, input = {}) {
  const issues = changeOperationIssues(definition);
  if (issues.length > 0) return { ok: false, issues, preview: null };
  const request = { operation: definition.key, target: input.target ?? null, args: input.args ?? {} };
  const confirmed = { change: request, targetVersion: null, confirmationId: 'testkit-not-confirmed' };
  issues.push(...(await callerIssues((caller) => definition.preview(caller, request), 'preview')));
  issues.push(...(await callerIssues((caller) => definition.apply(caller, confirmed), 'apply')));
  const preview = await definition.preview(input.caller ?? testCaller(), request);
  issues.push(...changePreviewIssues(preview));
  return { ok: issues.length === 0, issues, preview };
}

/**
 * @param {{ contributorId?: unknown, datasets?: unknown, pull?: unknown, viewerScoped?: unknown }} contributor
 * @param {{ viewer?: object }} [input]
 */
export async function exerciseViewerAnalytics(contributor, input = {}) {
  if (!isRecord(contributor) || typeof contributor.pull !== 'function' || !Array.isArray(contributor.datasets)) {
    return { ok: false, issues: ['contributor needs datasets and pull'], rows: {} };
  }
  const issues = contributor.viewerScoped === true ? [] : ['viewerScoped must be true'];
  /** @type {Record<string, unknown>} */
  const rows = {};
  for (const dataset of contributor.datasets) {
    const datasetId = String(dataset.datasetId);
    issues.push(...(await callerIssues((viewer) => contributor.pull({ datasetId, viewer }), `pull of ${datasetId}`)));
    rows[datasetId] = await contributor.pull({ datasetId, viewer: input.viewer ?? testCaller() });
    if (!Array.isArray(rows[datasetId])) issues.push(`pull of ${datasetId} must return rows`);
  }
  return { ok: issues.length === 0, issues, rows };
}
