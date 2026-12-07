import { conformanceCase } from '../result.mjs';
import { symbolCases } from '../symbolCases.mjs';

/** @param {{ catalog: { status: number, parsed: unknown } }} snapshot */
export function eventAreaCases(snapshot) {
  const body = snapshot.catalog.parsed;
  const events = body && typeof body === 'object' && Array.isArray(body.events) ? body.events : [];
  const bad = events.filter(
    (row) =>
      !row ||
      typeof row !== 'object' ||
      typeof row.name !== 'string' ||
      !row.schema ||
      typeof row.schema !== 'object'
  );
  return [
    ...symbolCases(snapshot, 'events'),
    conformanceCase(
      'events.schemas',
      snapshot.catalog.status === 200 && events.length > 0 && bad.length === 0,
      bad.length === 0 ? `${events.length} event schemas` : `${bad.length} events missing a schema`
    ),
  ];
}
