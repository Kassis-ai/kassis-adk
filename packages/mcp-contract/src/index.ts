/**
 * @deprecated Import from `@kassis/addon-api` or `@kassis/addon-api/mcp`. This entry point is removed in the next major kit release.
 */
export type {
  McpApiClient,
  McpContext,
  McpJson,
  McpJsonSchema,
  McpLog,
  McpPrincipal,
  McpPrincipalKind,
  McpToolAccess,
  McpToolDefinition,
  McpToolOutcome,
} from '@kassis/addon-api/mcp';

export { defineMcpTool, MCP_AGENT_RUN_ID_ARGUMENT } from '@kassis/addon-api/mcp';