import { browserExternals } from './browserExternals.mjs';
import { loadContractSnapshot } from './contributions/snapshot.mjs';
import { hostFetch } from './hostFetch.mjs';
import { readImportMap } from './importMap.mjs';
import { loadIsolationSnapshot } from './isolation/snapshot.mjs';
import { moduleExportNames } from './moduleExports.mjs';

export const REFERENCE_ADDON_ID = 'acme-swift-approval';
export const REFERENCE_MCP_TOOL = 'acme-swift-approval.list_pending';

/**
 * @param {string} baseUrl
 * @param {string} token
 */
export async function loadHostSnapshot(baseUrl, token) {
  const version = await hostFetch(baseUrl, '/api/v1/adk/version');
  const page = await hostFetch(baseUrl, '/');
  const catalog = await hostFetch(baseUrl, '/api/v1/adk/catalog', { token });
  const anonymousCatalog = await hostFetch(baseUrl, '/api/v1/adk/catalog');
  const toolPath = `/api/v1/addons/${REFERENCE_ADDON_ID}/_mcp/${REFERENCE_MCP_TOOL}`;
  const mcpTool = await hostFetch(baseUrl, toolPath, { token, method: 'POST', body: {} });
  const anonymousMcp = await hostFetch(baseUrl, toolPath, { method: 'POST', body: {} });
  const isolation = await loadIsolationSnapshot(baseUrl, token);
  const contracts = await loadContractSnapshot(baseUrl, token, catalog);
  const externals = browserExternals();
  const importMap = page.status === 200 ? readImportMap(page.text) : null;
  /** @type {Record<string, { status: number, text: string, exports: string[] }>} */
  const modules = {};
  if (importMap) {
    for (const name of Object.keys(externals)) {
      const target = importMap[name];
      if (typeof target !== 'string') continue;
      const loaded = await hostFetch(baseUrl, target);
      const served = loaded.status >= 200 && loaded.status < 300;
      modules[name] = {
        status: loaded.status,
        text: loaded.text,
        exports: served ? await moduleExportNames(baseUrl, target, loaded.text) : [],
      };
    }
  }
  return {
    baseUrl,
    token,
    version,
    page,
    catalog,
    anonymousCatalog,
    mcpTool,
    anonymousMcp,
    isolation,
    contracts,
    externals,
    importMap,
    modules,
  };
}
