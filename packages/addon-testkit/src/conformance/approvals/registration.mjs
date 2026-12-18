/**
 * Registration rules for ApprovableDefinition.
 * `describe` may be absent. A summary's title and labels are i18n keys.
 */

const REQUIRED = [
  'subjectType',
  'labelKey',
  'actions',
  'fields',
  'permissions',
  'load',
  'resolveMakers',
  'onApproved',
  'onRejected',
];

const TONES = new Set(['neutral', 'warn', 'danger']);
const LEGACY_FIELDS = ['fromEngine', 'holdIfCutOver'];

/**
 * @param {unknown} value
 * @returns {value is string}
 */
function isI18nKey(value) {
  return typeof value === 'string' && value.length > 0 && !/\s/.test(value);
}

/**
 * @param {unknown} text
 * @param {string} path
 * @returns {string[]}
 */
function textIssues(text, path) {
  if (!text || typeof text !== 'object') return [`${path} is required`];
  const key = /** @type {{ key?: unknown }} */ (text).key;
  if (!isI18nKey(key)) return [`${path}.key must be an i18n key`];
  return [];
}

/**
 * @param {unknown} link
 * @returns {string[]}
 */
function linkIssues(link) {
  if (!link || typeof link !== 'object') return ['link must be a resource or an href'];
  const row = /** @type {{ resourceType?: unknown, id?: unknown, href?: unknown }} */ (link);
  const resource =
    typeof row.resourceType === 'string' &&
    row.resourceType.length > 0 &&
    typeof row.id === 'string' &&
    row.id.length > 0;
  const href = typeof row.href === 'string' && row.href.length > 0;
  if (resource || href) return [];
  return ['link must name a resource or an href'];
}

/**
 * @param {unknown} summary
 * @returns {string[]}
 */
export function approvalSummaryIssues(summary) {
  if (!summary || typeof summary !== 'object') return ['summary is required'];
  const row = /** @type {{ title?: unknown, subtitle?: unknown, link?: unknown, facts?: unknown, change?: unknown }} */ (
    summary
  );
  /** @type {string[]} */
  const issues = [...textIssues(row.title, 'title')];
  if (row.subtitle != null) issues.push(...textIssues(row.subtitle, 'subtitle'));
  if (row.link != null) issues.push(...linkIssues(row.link));
  if (!Array.isArray(row.facts)) {
    issues.push('facts is required');
  } else {
    row.facts.forEach((fact, index) => {
      const item = /** @type {{ labelKey?: unknown, value?: unknown, tone?: unknown }} */ (fact);
      if (!item || !isI18nKey(item.labelKey)) issues.push(`facts[${index}].labelKey must be an i18n key`);
      if (!item || typeof item.value !== 'string') issues.push(`facts[${index}].value is required`);
      if (item && item.tone != null && !TONES.has(String(item.tone))) {
        issues.push(`facts[${index}].tone is not a known tone`);
      }
    });
  }
  if (row.change != null) {
    if (!Array.isArray(row.change)) {
      issues.push('change must be a list');
    } else {
      row.change.forEach((change, index) => {
        const item = /** @type {{ labelKey?: unknown, to?: unknown }} */ (change);
        if (!item || !isI18nKey(item.labelKey)) issues.push(`change[${index}].labelKey must be an i18n key`);
        if (!item || typeof item.to !== 'string') issues.push(`change[${index}].to is required`);
      });
    }
  }
  return issues;
}

/**
 * @param {unknown} definition
 * @returns {string[]}
 */
export function approvableRegistrationIssues(definition) {
  if (!definition || typeof definition !== 'object') return ['definition is required'];
  const row = /** @type {Record<string, unknown>} */ (definition);
  /** @type {string[]} */
  const issues = [];
  for (const key of REQUIRED) {
    if (row[key] == null) issues.push(`missing ${key}`);
  }
  if ('describe' in row && row.describe != null && typeof row.describe !== 'function') {
    issues.push('describe must be a function when set');
  }
  for (const key of LEGACY_FIELDS) {
    if (key in row && row[key] != null) issues.push(`${key} is not part of the registration`);
  }
  return issues;
}

/**
 * @param {unknown} principal
 * @returns {string[]}
 */
export function approvalPrincipalIssues(principal) {
  if (!principal || typeof principal !== 'object') return ['applier context principal is required'];
  const row = /** @type {{ kind?: unknown, userId?: unknown }} */ (principal);
  if (row.kind !== 'user' && row.kind !== 'service') {
    return ['applier context principal.kind is required'];
  }
  if (row.kind === 'user' && typeof row.userId !== 'number') {
    return ['applier context principal.userId is required'];
  }
  if (row.kind === 'service' && row.userId != null && typeof row.userId !== 'number') {
    return ['applier context principal.userId is required'];
  }
  return [];
}

/**
 * Runs `describe` when the addon set it, then the approved hook, with one applier context.
 * @param {object} definition
 * @param {object} ctx
 * @returns {Promise<{ ok: boolean, issues: string[], summary: unknown, principal: unknown }>}
 */
export async function exerciseApprovableRegistration(definition, ctx) {
  const issues = approvableRegistrationIssues(definition);
  if (issues.length > 0) return { ok: false, issues, summary: null, principal: null };
  const row = /** @type {{ describe?: (subject: object, proposedChange: object | null, action: string) => unknown, onApproved: (ctx: object) => Promise<void>, actions?: { key?: string }[] }} */ (
    definition
  );
  let summary = null;
  if (typeof row.describe === 'function') {
    const action = row.actions?.[0]?.key ?? '';
    summary = await row.describe({}, null, action);
    issues.push(...approvalSummaryIssues(summary));
  }
  if (issues.length > 0) return { ok: false, issues, summary, principal: null };
  await row.onApproved(ctx);
  const principal = ctx && typeof ctx === 'object' ? /** @type {{ principal?: unknown }} */ (ctx).principal : null;
  const principalProblems = approvalPrincipalIssues(principal);
  if (principalProblems.length > 0) {
    return { ok: false, issues: principalProblems, summary, principal };
  }
  return { ok: true, issues: [], summary, principal };
}
