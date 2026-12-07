#!/usr/bin/env node
/**
 * kassis-adk MCP server. Stdio transport is newline-delimited JSON.
 * The command work is in this package.
 */
import { startAdkMcpServer } from '../mcpServer.ts';

await startAdkMcpServer();
