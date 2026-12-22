/**
 * Offline check that each record type an addon declares is closed to outsiders and open to
 * an insider. The addon's own test gives one function per handler or route of the type. Each
 * runs as two outsiders first, then as the insider, so an insider's change cannot hide a leak:
 * one outsider holds no permission, the other holds the type's view permissions and is not
 * on the record. Issues name the type and the handler and never quote an answer.
 */
import { testCaller } from './exercise.mjs';
import { classifyAnswer, classifyThrown } from './outsiderAnswers.mjs';

/** Every way a record can reach a person. A type leaves out the ones it does not have. */
export const OUTSIDER_HANDLERS = Object.freeze([
  'open',
  'search',
  'preview',
  'related',
  'outcomeCounts',
  'changePreview',
  'changeApply',
  'changeApplyAll',
  'analytics',
  'capability',
]);

const PERMISSION_HOLDER = 'who holds the view permission but may not open the record';

/** @param {unknown} value */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** @param {unknown} value */
function isReason(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/**
 * `sees` is asked about every answer, a refusal and a thrown error included. For an answer
 * that is not a refusal it is the judge, because such an answer may never be empty.
 * @param {string} name
 * @param {(caller: unknown) => unknown} run
 * @param {unknown} caller
 * @param {unknown} sees
 */
async function outcomeFor(name, run, caller, sees) {
  let outcome;
  let shown;
  try {
    shown = await run(caller);
    outcome = classifyAnswer(shown, name);
  } catch (error) {
    ({ outcome, shown } = classifyThrown(error));
  }
  if (typeof sees !== 'function') return outcome;
  if (sees(shown, name) === true) return 'answered';
  return outcome === 'answered' ? 'nothing' : outcome;
}

/**
 * @param {unknown} manifest
 * @returns {{ type: string, abilities: Record<string, unknown>, viewPermissions: string[] }[]}
 */
function declaredTypes(manifest) {
  const list = isRecord(manifest) && Array.isArray(manifest.resourceTypes) ? manifest.resourceTypes : [];
  return list.flatMap((item) => {
    if (!isRecord(item) || typeof item.type !== 'string') return [];
    const listed = Array.isArray(item.viewPermissions) ? item.viewPermissions : [];
    return [
      {
        type: item.type,
        abilities: isRecord(item.abilities) ? item.abilities : {},
        viewPermissions: listed.filter((name) => typeof name === 'string' && name.trim() !== ''),
      },
    ];
  });
}

/**
 * The two outsiders. Neither shares a user id with the insider, so a rule that goes by the
 * person does not take one for the other.
 * @param {ReturnType<typeof declaredTypes>[number]} declared
 * @param {Record<string, unknown>} subject
 */
function outsidersOf(declared, subject) {
  const insider = isRecord(subject.insider) && isRecord(subject.insider.principal) ? subject.insider.principal.userId : null;
  const person = (userId) => ({ kind: 'user', userId: userId === insider ? userId + 100 : userId, email: null });
  const first = subject.outsider ?? testCaller({ principal: person(9001) });
  if (isReason(subject.skipPermissionOutsider)) return { first, second: null, problem: null };
  if (subject.permissionOutsider) return { first, second: subject.permissionOutsider, problem: null };
  if (declared.viewPermissions.length > 0) {
    return { first, second: testCaller({ principal: person(9002), permissions: declared.viewPermissions }), problem: null };
  }
  const problem = `${declared.type}: the manifest lists no view permission, so give permissionOutsider (a signed-in person who is not on the record) or a reason in skipPermissionOutsider`;
  return { first, second: null, problem };
}

/**
 * @param {ReturnType<typeof declaredTypes>[number]} declared
 * @param {Record<string, unknown>} subject
 */
function subjectIssues(declared, subject) {
  const handlers = isRecord(subject.handlers) ? subject.handlers : {};
  const skip = isRecord(subject.skip) ? subject.skip : {};
  const required = ['open', ...['search', 'preview'].filter((name) => declared.abilities[name] === true)];
  const left = subject.skipPermissionOutsider;
  return [
    ...(isRecord(subject.insider) ? [] : [`${declared.type}: insider is required`]),
    ...(left === undefined || isReason(left) ? [] : [`${declared.type}: skipPermissionOutsider gives no reason`]),
    ...required
      .filter((name) => typeof handlers[name] !== 'function' && !isReason(skip[name]))
      .map((name) => `${declared.type}: no ${name} handler was given, and skip gives no reason`),
    ...Object.keys(handlers)
      .filter((name) => typeof handlers[name] !== 'function')
      .map((name) => `${declared.type}: ${name} must be a function`),
  ];
}

/**
 * @param {string} label type and handler
 * @param {string} outcome
 * @param {string} who
 */
function outsiderIssues(label, outcome, who) {
  if (outcome === 'answered') return [`${label} answered an outsider${who}`];
  if (outcome === 'leaky') return [`${label} refused an outsider${who} with more than a code and a message`];
  return outcome === 'broken' ? [`${label} failed with an error for an outsider${who} instead of refusing`] : [];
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
  /** @type {{ type: string, handler: string, outsider: string, permissionOutsider: string, insider: string }[]} */
  const checked = [];
  for (const entry of declared) {
    const subject = records[entry.type];
    if (!isRecord(subject)) {
      issues.push(`${entry.type}: no outsider check was given`);
      continue;
    }
    const { first, second, problem } = outsidersOf(entry, subject);
    const problems = [...subjectIssues(entry, subject), ...(problem ? [problem] : [])];
    issues.push(...problems);
    if (problems.length > 0) continue;
    for (const [handler, run] of Object.entries(subject.handlers ?? {})) {
      const label = `${entry.type}: ${handler}`;
      const row = {
        type: entry.type,
        handler,
        outsider: await outcomeFor(handler, run, first, subject.sees),
        permissionOutsider: second ? await outcomeFor(handler, run, second, subject.sees) : 'skipped',
        insider: await outcomeFor(handler, run, subject.insider, subject.sees),
      };
      checked.push(row);
      issues.push(
        ...outsiderIssues(label, row.outsider, ''),
        ...outsiderIssues(label, row.permissionOutsider, ` ${PERMISSION_HOLDER}`),
        ...(row.insider === 'answered' ? [] : [`${label} gave the insider no record (${row.insider})`])
      );
    }
  }
  return { ok: issues.length === 0, issues, checked };
}
