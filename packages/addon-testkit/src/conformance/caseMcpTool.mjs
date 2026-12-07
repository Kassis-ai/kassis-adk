/**
 * One MCP tool. Live lab L9 posts the session token to the addon forwarder.
 * The tool is the reference addon's `acme-swift-approval.list_pending`.
 * The host must already be running that addon; this case does not install it.
 */
import { passCase, failCase } from './caseResult.mjs';
import { clip, hostRequest } from './hostClient.mjs';

export const MCP_TOOL_CASE_ID = 'mcp-tool';
const TOOL_PATH = '/api/v1/addons/acme-swift-approval/_mcp/acme-swift-approval.list_pending';

/**
 * @param {import('./hostClient.mjs').HostConformanceContext} ctx
 * @returns {Promise<import('./hostConformance.d.ts').HostCaseResult>}
 */
export async function hostMcpTool(ctx) {
  const reply = await hostRequest(ctx, {
    method: 'POST',
    path: TOOL_PATH,
    useToken: true,
    jsonBody: {},
  });
  if (reply.status === 0) return failCase(MCP_TOOL_CASE_ID, clip(reply.text));
  if (reply.status !== 200) {
    return failCase(
      MCP_TOOL_CASE_ID,
      `POST ${TOOL_PATH} status=${reply.status} body=${clip(reply.text)}. Install and enable acme-swift-approval, then call with a token that holds acme-swift-approval.view.`
    );
  }
  return passCase(MCP_TOOL_CASE_ID, `POST ${TOOL_PATH} returned 200`);
}
