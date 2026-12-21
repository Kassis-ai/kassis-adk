/**
 * Offline check that each record type an addon declares is closed to an outsider and open to
 * an insider. The addon's own test gives one function per handler or route of the type. Each
 * runs as the outsider first, then as the insider, so an insider's change cannot hide a leak.
 * Issues name the type and the handler and never quote an answer.
 */
import { testCaller } from './exercise.mjs';

/** Every way a record can reach a person. A type leaves out the ones it does not have. */
export const OUTSIDER_HANDLERS = Object.freeze([
  'open',
  'search',
  'preview',
  'related',
  'outcomeCounts',
  'changePreview',
  'changeApply',
  'analytics',
  'capability',
]);

const REFUSED_STATUSES = new Set([401, 403, 404]);
const ENVELOPE_FIELDS = new Set(['success', 'error', 'message', 'code', 'details']);

/** @param {unknown} value */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** @param {unknown} value */
function isBlank(value) {
  if (value === undefined || value === null || value === false || value === 0 || value === '') return true;
  if (Array.isArray(value)) return value.every(isBlank);
  if (value instanceof Map || value instanceof Set) return value.size === 0;
  if (value instanceof Date) return false;
  return isRecord(value) && Object.values(value).every(isBlank);
}

/**
 * An HTTP answer has a numeric status and nothing else a record would have.
 * @param {Record<string, unknown>} answer
 */
function isHttpAnswer(answer) {
  return typeof answer.status === 'number' && answer.status >= 100 && answer.status < 600 && !('id' in answer);
}

/**
 * The host's error envelope: `success: false` and only fields that describe the error.
 * @param {Record<string, unknown>} answer
 */
function isErrorEnvelope(answer) {
  return answer.success === false && Object.keys(answer).every((key) => ENVELOPE_FIELDS.has(key));
}

/**
 * A change step reports a refusal as a value. Only those two handlers do: a record that some
 * other handler returns may carry a status of its own that reads `failed`.
 * @param {Record<string, unknown>} answer
 * @param {string} handler
 * @returns {'refused' | 'broken' | null}
 */
function changeRefusal(answer, handler) {
  if (handler === 'changePreview') return answer.status === 'refused' ? 'refused' : null;
  if (handler !== 'changeApply' || answer.status !== 'failed') return null;
  return answer.reason === 'error' ? 'broken' : 'refused';
}

/**
 * `refused`, `nothing`, `answered`, or `broken` for a server error, which proves neither.
 * @param {unknown} answer
 * @param {string} handler
 * @returns {'refused' | 'nothing' | 'answered' | 'broken'}
 */
function classifyAnswer(answer, handler) {
  if (!isRecord(answer)) return isBlank(answer) ? 'nothing' : 'answered';
  if (isHttpAnswer(answer)) {
    if (REFUSED_STATUSES.has(Number(answer.status))) return 'refused';
    if (Number(answer.status) >= 400) return 'broken';
    return classifyAnswer('body' in answer ? answer.body : answer.data, handler);
  }
  if (isErrorEnvelope(answer)) return 'refused';
  if (answer.success === true && 'data' in answer) return classifyAnswer(answer.data, handler);
  return changeRefusal(answer, handler) ?? (isBlank(answer) ? 'nothing' : 'answered');
}

/**
 * @param {string} name
 * @param {(caller: unknown) => unknown} run
 * @param {unknown} caller
 * @param {unknown} sees
 */
async function outcomeFor(name, run, caller, sees) {
  let answer;
  try {
    answer = await run(caller);
  } catch {
    return 'refused';
  }
  const outcome = classifyAnswer(answer, name);
  if (typeof sees !== 'function' || outcome === 'refused' || outcome === 'broken') return outcome;
  return sees(answer, name) === true ? 'answered' : 'nothing';
}

/**
 * @param {unknown} manifest
 * @returns {{ type: string, abilities: Record<string, unknown> }[]}
 */
function declaredTypes(manifest) {
  const list = isRecord(manifest) && Array.isArray(manifest.resourceTypes) ? manifest.resourceTypes : [];
  return list.flatMap((item) =>
    isRecord(item) && typeof item.type === 'string'
      ? [{ type: item.type, abilities: isRecord(item.abilities) ? item.abilities : {} }]
      : []
  );
}

/**
 * @param {{ type: string, abilities: Record<string, unknown> }} declared
 * @param {Record<string, unknown>} subject
 */
function subjectIssues(declared, subject) {
  const handlers = isRecord(subject.handlers) ? subject.handlers : {};
  const skip = isRecord(subject.skip) ? subject.skip : {};
  const required = ['open', ...['search', 'preview'].filter((name) => declared.abilities[name] === true)];
  return [
    ...(isRecord(subject.insider) ? [] : [`${declared.type}: insider is required`]),
    ...required
      .filter((name) => typeof handlers[name] !== 'function' && !(typeof skip[name] === 'string' && skip[name].trim() !== ''))
      .map((name) => `${declared.type}: no ${name} handler was given, and skip gives no reason`),
    ...Object.keys(handlers)
      .filter((name) => typeof handlers[name] !== 'function')
      .map((name) => `${declared.type}: ${name} must be a function`),
  ];
}

/**
 * @param {string} type
 * @param {string} name
 * @param {string} outsider
 * @param {string} insider
 */
function outcomeIssues(type, name, outsider, insider) {
  return [
    ...(outsider === 'answered' ? [`${type}: ${name} answered an outsider`] : []),
    ...(outsider === 'broken' ? [`${type}: ${name} failed with an error for an outsider instead of refusing`] : []),
    ...(insider === 'answered' ? [] : [`${type}: ${name} gave the insider no record (${insider})`]),
  ];
}

/**
 * @param {{ manifest: unknown, records: Record<string, Record<string, unknown>> }} input
 */
export async function exerciseOutsiders(input) {
  const records = isRecord(input?.records) ? input.records : {};
  const declared = declaredTypes(input?.manifest);
  const known = new Set(declared.map((entry) => entry.type));
  /** @type {string[]} */
  const issues = Object.keys(records)
    .filter((type) => !known.has(type))
    .map((type) => `${type} is not a record type of the manifest`);
  if (declared.length === 0) issues.push('the manifest declares no record type');
  /** @type {{ type: string, handler: string, outsider: string, insider: string }[]} */
  const checked = [];
  for (const entry of declared) {
    const subject = records[entry.type];
    if (!isRecord(subject)) {
      issues.push(`${entry.type}: no outsider check was given`);
      continue;
    }
    const problems = subjectIssues(entry, subject);
    issues.push(...problems);
    if (problems.length > 0) continue;
    const outsider = subject.outsider ?? testCaller();
    for (const [handler, run] of Object.entries(subject.handlers ?? {})) {
      const row = {
        type: entry.type,
        handler,
        outsider: await outcomeFor(handler, run, outsider, subject.sees),
        insider: await outcomeFor(handler, run, subject.insider, subject.sees),
      };
      checked.push(row);
      issues.push(...outcomeIssues(row.type, handler, row.outsider, row.insider));
    }
  }
  return { ok: issues.length === 0, issues, checked };
}
