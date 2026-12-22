/**
 * Offline checks of what an addon registers for the search agent: outcome counts, index text,
 * a change operation, and a viewer-scoped analytics contributor. Each `exercise*` function
 * also calls the handler with no caller and with a service caller, and expects a refusal:
 * a handler that answers without a signed-in user fails.
 */

import { CODE, callerIssues, isI18nKey, isRecord, isText, testCaller } from './exerciseShared.mjs';

export {
  changeOperationIssues,
  changePreviewIssues,
  exerciseChangeBatch,
  exerciseChangeOperation,
  previewAnswerIssues,
} from './exerciseChanges.mjs';
export { testCaller, testServiceCaller } from './exerciseShared.mjs';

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
 * @param {string} resourceType the registered type
 * @param {readonly string[]} [askedIds] the ids `read` was called with: a host refuses any other
 */
export function indexRecordTextIssues(record, resourceType, askedIds) {
  if (!isRecord(record)) return ['record text is required'];
  const ref = isRecord(record.record) ? record.record : {};
  const passages = Array.isArray(record.passages) ? record.passages : null;
  const keys = (passages ?? []).map((passage) => (isRecord(passage) ? passage.key : undefined));
  const refs = record.alsoRequires == null ? [] : record.alsoRequires;
  return [
    ...(ref.resourceType === resourceType ? [] : [`record.resourceType must be ${resourceType}`]),
    ...(isText(ref.id) ? [] : ['record.id is required']),
    ...(!Array.isArray(askedIds) || askedIds.includes(ref.id) ? [] : ['record.id was not asked for']),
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
