import { conformanceCase } from '../result.mjs';
import { REFERENCE_MCP_TOOL } from '../snapshot.mjs';

/**
 * @param {{ anonymousMcp: { status: number }, mcpTool: { status: number, parsed: unknown } }} snapshot
 */
export function mcpAreaCases(snapshot) {
  const denied = snapshot.anonymousMcp.status === 401 || snapshot.anonymousMcp.status === 403;
  const body = snapshot.mcpTool.parsed;
  const answered = snapshot.mcpTool.status === 200 && body !== null && typeof body === 'object';
  return [
    conformanceCase(
      'mcp.anonymous',
      denied,
      `POST ${REFERENCE_MCP_TOOL} without a token status=${snapshot.anonymousMcp.status}`
    ),
    conformanceCase(
      'mcp.answered',
      answered,
      `POST ${REFERENCE_MCP_TOOL} status=${snapshot.mcpTool.status}`
    ),
  ];
}
