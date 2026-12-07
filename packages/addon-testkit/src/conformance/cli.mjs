#!/usr/bin/env node
/**
 * Host conformance CLI. The Kassis live lab runs:
 *   node <this file> --base-url=http://localhost --token=<admin bearer>
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { runHostConformance } from './runHostConformance.mjs';

/**
 * @param {string} name
 */
function argValue(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : '';
}

async function main() {
  const baseUrl = argValue('base-url') || process.env.KASSIS_LAB_URL || '';
  const token = argValue('token') || process.env.KASSIS_LAB_TOKEN || '';
  if (!baseUrl || !token) {
    process.stderr.write('Pass --base-url and --token.\n');
    process.exitCode = 1;
    return;
  }
  const report = await runHostConformance({ baseUrl, token });
  for (const row of report.cases) {
    process.stdout.write(`${JSON.stringify(row)}\n`);
  }
  process.exitCode = report.ok ? 0 : 1;
}

const isEntry =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'host conformance failed'}\n`);
    process.exitCode = 1;
  });
}
