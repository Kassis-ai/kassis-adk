import { conformanceCase } from '../result.mjs';
import { REFERENCE_MCP_TOOL } from '../snapshot.mjs';

/**
 * @param {unknown} parsed
 */
function catalogOf(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  return parsed;
}

/**
 * @param {{ catalog: { status: number, parsed: unknown }, anonymousCatalog: { status: number }, mcpTool: { status: number } }} snapshot
 */
export function platformCases(snapshot) {
  const catalog = catalogOf(snapshot.catalog.parsed);
  const facades = catalog && Array.isArray(catalog.facades) ? catalog.facades : [];
  const events = catalog && Array.isArray(catalog.events) ? catalog.events : [];
  const route = facades.some(
    (row) => row && typeof row === 'object' && row.method === 'ctx.routes.mount'
  );
  const event = events.some(
    (row) => row && typeof row === 'object' && typeof row.name === 'string' && row.schema && typeof row.schema === 'object'
  );
  const denied = snapshot.anonymousCatalog.status === 401 || snapshot.anonymousCatalog.status === 403;
  return [
    conformanceCase(
      'routes.one',
      snapshot.catalog.status === 200 && route,
      `catalog status=${snapshot.catalog.status} ctx.routes.mount=${route}`
    ),
    conformanceCase(
      'events.one',
      snapshot.catalog.status === 200 && event,
      `catalog status=${snapshot.catalog.status} events=${events.length}`
    ),
    conformanceCase(
      'mcp.tool',
      snapshot.mcpTool.status === 200,
      `POST ${REFERENCE_MCP_TOOL} status=${snapshot.mcpTool.status}`
    ),
    conformanceCase(
      'permissions.deny',
      denied,
      `GET /api/v1/adk/catalog without a token status=${snapshot.anonymousCatalog.status}`
    ),
  ];
}
