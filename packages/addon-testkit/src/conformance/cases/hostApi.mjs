import { hostApiSatisfies } from '../hostApiRange.mjs';
import { conformanceCase } from '../result.mjs';

const ACCEPTED = '^1.0.0';
const REFUSED = '^9.0.0';

/**
 * @param {{ version: { status: number, parsed: unknown } }} snapshot
 */
export function hostApiCases(snapshot) {
  const body = snapshot.version.parsed;
  const hostApi =
    body && typeof body === 'object' && 'hostApi' in body && typeof body.hostApi === 'string'
      ? body.hostApi
      : '';
  const reachable = snapshot.version.status === 200 && hostApi.length > 0;
  return [
    conformanceCase(
      'host-api.accept',
      reachable && hostApiSatisfies(ACCEPTED, hostApi),
      reachable
        ? `hostApi ${hostApi} against ${ACCEPTED}`
        : `GET /api/v1/adk/version status=${snapshot.version.status}`
    ),
    conformanceCase(
      'host-api.refuse',
      reachable && !hostApiSatisfies(REFUSED, hostApi),
      reachable
        ? `hostApi ${hostApi} is outside ${REFUSED}`
        : `GET /api/v1/adk/version status=${snapshot.version.status}`
    ),
  ];
}
