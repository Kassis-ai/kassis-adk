import { conformanceCase } from '../result.mjs';
import { ISOLATION_LEGACY_PROBES, ISOLATION_PROBE_PATH, ISOLATION_PROBES } from './probes.mjs';

/**
 * @typedef {{ status: number, parsed: unknown }} ProbeResponse
 * @typedef {{ declared: ProbeResponse, legacy: ProbeResponse, anonymous: { status: number } }} IsolationSnapshot
 * @typedef {{ refused: boolean, code: string | null }} ProbeAnswer
 */

const GROUPS = [
  ['read-access-write', 'writes to a readAccess table'],
  ['non-owned-ddl', 'DDL on a table the addon does not own'],
  ['undeclared-host-service', 'host services missing from hostServices'],
  ['declared-access', 'reads, declared write grants, owned DDL and declared services'],
];

/** @param {unknown} value */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * @param {ProbeResponse} response
 * @returns {Map<string, ProbeAnswer>}
 */
function answersOf(response) {
  /** @type {Map<string, ProbeAnswer>} */
  const answers = new Map();
  const body = response.status === 200 && isRecord(response.parsed) ? response.parsed : {};
  const results = Array.isArray(body.results) ? body.results : [];
  for (const row of results) {
    if (!isRecord(row) || typeof row.id !== 'string' || typeof row.refused !== 'boolean') continue;
    answers.set(row.id, { refused: row.refused, code: typeof row.code === 'string' ? row.code : null });
  }
  return answers;
}

/** @param {ProbeResponse} response */
function modesOf(response) {
  const body = isRecord(response.parsed) ? response.parsed : {};
  const modes = isRecord(body.modes) ? body.modes : {};
  return { database: modes.database, hostServices: modes.hostServices };
}

/**
 * @param {{ id: string, expect: string | null }} probe
 * @param {ProbeAnswer | undefined} answer
 */
function probeProblem(probe, answer) {
  if (!answer) return `${probe.id}: no answer`;
  if (probe.expect === null) return answer.refused ? `${probe.id}: refused (${answer.code ?? 'no code'})` : null;
  if (!answer.refused) return `${probe.id}: allowed, expected ${probe.expect}`;
  return answer.code === probe.expect ? null : `${probe.id}: code ${answer.code ?? 'none'}, expected ${probe.expect}`;
}

/** @param {{ isolation: IsolationSnapshot }} snapshot */
export function isolationCases(snapshot) {
  const { declared, legacy, anonymous } = snapshot.isolation;
  const modes = modesOf(declared);
  const enforced = modes.database === 'enforce' && modes.hostServices === 'enforce';
  const declaredAnswers = answersOf(declared);
  const legacyAnswers = answersOf(legacy);
  const probes = [
    ...ISOLATION_PROBES.map((probe) => ({ probe, answer: declaredAnswers.get(probe.id) })),
    ...ISOLATION_LEGACY_PROBES.map((probe) => ({ probe, answer: legacyAnswers.get(probe.id) })),
  ];
  const reachable = declared.status === 200 && legacy.status === 200;
  return [
    conformanceCase(
      'isolation.anonymous',
      anonymous.status === 401 || anonymous.status === 403,
      `POST ${ISOLATION_PROBE_PATH} without a token status=${anonymous.status}`
    ),
    conformanceCase(
      'isolation.mode',
      reachable && enforced,
      reachable
        ? `database=${String(modes.database)} hostServices=${String(modes.hostServices)}`
        : `POST ${ISOLATION_PROBE_PATH} status=${declared.status}/${legacy.status}`
    ),
    ...GROUPS.map(([group, label]) => {
      const rows = probes.filter(({ probe }) => probe.group === group);
      const problems = rows.flatMap(({ probe, answer }) => probeProblem(probe, answer) ?? []);
      return conformanceCase(
        `isolation.${group}`,
        reachable && problems.length === 0,
        problems.length === 0 ? `${rows.length} probes: ${label}` : problems.join('; ')
      );
    }),
  ];
}
