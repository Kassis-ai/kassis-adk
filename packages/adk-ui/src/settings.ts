/** Where new addon folders are created. The agent key stays in its own file. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function settingsPath(): string {
  return path.join(os.homedir(), '.kassis', 'adk-ui-settings.json');
}

export function defaultAddonsRoot(): string {
  const documents = path.join(os.homedir(), 'Documents');
  return path.join(fs.existsSync(documents) ? documents : os.homedir(), 'Kassis Addons');
}

export function readAddonsRoot(): string {
  try {
    const parsed = JSON.parse(fs.readFileSync(settingsPath(), 'utf8')) as { addonsRoot?: unknown };
    if (typeof parsed.addonsRoot === 'string' && parsed.addonsRoot.trim()) return parsed.addonsRoot.trim();
  } catch {
    // A missing settings file uses the default folder.
  }
  return defaultAddonsRoot();
}

export async function checkAgent(endpoint: string, key: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return 'The agent endpoint is not a URL';
  }
  url.pathname = url.pathname.replace(/\/chat\/completions$/, '/models');
  try {
    const response = await fetchImpl(url, { headers: { authorization: `Bearer ${key}` } });
    return response.ok ? 'Agent API is reachable' : `Agent API returned ${response.status}`;
  } catch (error) {
    return error instanceof Error ? error.message : 'Agent API did not answer';
  }
}

export function writeAddonsRoot(root: string): void {
  fs.mkdirSync(path.dirname(settingsPath()), { recursive: true });
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(settingsPath(), `${JSON.stringify({ addonsRoot: root }, null, 2)}\n`);
}
