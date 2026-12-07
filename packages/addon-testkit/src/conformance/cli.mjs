/**
 * node packages/addon-testkit/src/conformance/cli.mjs --base-url=http://localhost --token=...
 * Token may also come from KASSIS_HOST_TOKEN. Base URL may come from KASSIS_LAB_URL.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHostConformance } from './runHostConformance.mjs';

/**
 * @param {string} name
 * @returns {string}
 */
function arg(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((item) => item.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : '';
}

async function main() {
  const baseUrl = arg('base-url') || process.env.KASSIS_LAB_URL || process.env.KASSIS_HOST_BASE_URL || '';
  const token = arg('token') || process.env.KASSIS_HOST_TOKEN || '';
  if (!baseUrl || !token) {
    process.stderr.write(
      'host conformance needs --base-url and --token (or KASSIS_LAB_URL and KASSIS_HOST_TOKEN)\n'
    );
    process.exit(1);
  }
  const result = await runHostConformance({ baseUrl, token });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result.exitCode);
}

const self = fileURLToPath(import.meta.url);
const invoked = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invoked === self) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : 'host conformance failed';
    process.stderr.write(`${message}\n`);
    process.exit(1);
  });
}
