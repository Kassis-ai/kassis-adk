/**
 * Client-journey checks against a dev host that is already running.
 *
 * Health is GET /api/v1/addons/<id>/health (200 or 204).
 * The UI module is named in the page import map and then fetched.
 * The scaffolded read-only MCP tool must answer with its own name.
 */
import fs from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import {
  blockedDevhostNotice,
  stopDevhostContainers,
  whenDevhostPublished,
} from './adk-clean-room-devhost.mjs';

/**
 * @param {string} html
 * @returns {Record<string, string> | null}
 */
export function importMapFromHtml(html) {
  const match = html.match(/<script type="importmap">([\s\S]*?)<\/script>/i);
  if (!match || match[1] === undefined) return null;
  const parsed = JSON.parse(match[1]);
  const imports = parsed && typeof parsed === 'object' ? parsed.imports : null;
  if (!imports || typeof imports !== 'object' || Array.isArray(imports)) return null;
  /** @type {Record<string, string>} */
  const map = {};
  for (const [name, target] of Object.entries(imports)) {
    if (typeof target === 'string') map[name] = target;
  }
  return map;
}

/**
 * @param {string} stdout
 * @returns {{ ok?: boolean, data?: { url?: string } } | null}
 */
function cliPayload(stdout) {
  const line = stdout
    .trim()
    .split(/\r?\n/)
    .find((entry) => entry.startsWith('{'));
  if (!line) return null;
  return JSON.parse(line);
}

/**
 * @param {string} baseUrl
 * @param {string} addonId
 */
export async function assertClientOnDevhost(baseUrl, addonId) {
  const root = baseUrl.replace(/\/$/, '');
  const healthUrl = `${root}/api/v1/addons/${encodeURIComponent(addonId)}/health`;
  // Docker publishes the port before the isolated runner finishes initialize().
  const health = await waitForHealth(healthUrl);
  if (health.status !== 200 && health.status !== 204) {
    throw new Error(`health ${health.status} at ${healthUrl}`);
  }
  const page = await fetch(`${root}/`);
  if (page.status !== 200) throw new Error(`dev host page ${page.status}`);
  const map = importMapFromHtml(await page.text());
  const hostPath = map && map['@kassis/host-sdk'];
  if (typeof hostPath !== 'string') throw new Error('import map has no @kassis/host-sdk');
  const hostModule = await fetch(new URL(hostPath, `${root}/`));
  if (hostModule.status !== 200) {
    throw new Error(`@kassis/host-sdk module ${hostModule.status} at ${hostPath}`);
  }
  const uiKey = map ? Object.keys(map).find((name) => name.includes(addonId)) : undefined;
  const uiPath = typeof uiKey === 'string' ? map[uiKey] : `/addons-ui/${addonId}/index.js`;
  const uiModule = await fetch(new URL(uiPath, `${root}/`));
  if (uiModule.status !== 200) throw new Error(`addon UI ${uiModule.status} at ${uiPath}`);
  const tool = `${addonId}.ping`;
  const mcpUrl = `${root}/api/v1/addons/${encodeURIComponent(addonId)}/_mcp/${encodeURIComponent(tool)}`;
  const mcp = await fetch(mcpUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  if (!mcp.ok) throw new Error(`MCP tool ${tool} was not forwarded (HTTP ${mcp.status})`);
  const result = await mcp.json();
  if (result?.data?.ok !== true || result.data.tool !== tool) {
    throw new Error(`Unexpected result from MCP tool ${tool}`);
  }
}

/** @param {string} url */
async function waitForHealth(url) {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (response.status !== 502 && response.status !== 503) return response;
      await response.body?.cancel();
    } catch (error) {
      if (attempt >= 30) throw error;
    } finally {
      clearTimeout(timeout);
    }
    if (attempt >= 30) throw new Error(`Devhost unavailable at ${url}`);
    await delay(500);
  }
}

/**
 * @param {string} addonDir
 * @param {(args: readonly string[]) => { stdout: string }} runCli
 */
export async function runPackagedDevhost(addonDir, runCli) {
  const found = await whenDevhostPublished();
  if (!found.published) {
    process.stdout.write(blockedDevhostNotice(found.image));
    return;
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(addonDir, 'manifest.json'), 'utf8'));
  const addonId = manifest && typeof manifest.id === 'string' ? manifest.id : '';
  if (!addonId) throw new Error('dev host journey needs a manifest id');
  process.stdout.write(`dev ${found.image}\n`);
  try {
    const started = runCli(['dev', `--image=${found.image}`, '--json']);
    const parsed = cliPayload(started.stdout);
    const url = parsed && parsed.data && typeof parsed.data.url === 'string' ? parsed.data.url : '';
    if (!parsed || parsed.ok !== true || !url) {
      throw new Error(`kassis-addon dev did not publish a URL\n${started.stdout}`);
    }
    await assertClientOnDevhost(url, addonId);
  } finally {
    stopDevhostContainers(addonId);
  }
}
