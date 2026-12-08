/**
 * Fast local gate. Runs every check and reports all failures (does not stop at the first).
 * Opt in from git with: npm run hooks:install
 *
 * This does not build the packages and does not run the test suite.
 * Before a push, also run npm run gate.
 */
import { spawnSync } from 'node:child_process';

const FAST_CHECKS = [
  'ci:size:files',
  'ci:code-map',
  'ci:skills:copies',
  'lint',
  'ci:packages:addon-sdk-boundary',
  'ci:adk:client-docs-mirror',
  'ci:deps:lockfile-platforms',
];

const failures = [];

for (const script of FAST_CHECKS) {
  const started = Date.now();
  const result = spawnSync('npm', ['run', script], {
    shell: true,
    encoding: 'utf8',
    env: { ...process.env, CI: 'true', FORCE_COLOR: '0' },
  });
  const secs = Math.round((Date.now() - started) / 1000);
  const ok = result.status === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${script} (${secs}s)`);
  if (!ok) {
    const tail = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim().split('\n').slice(-20);
    for (const line of tail) console.log(`  ${line}`);
    failures.push(script);
  }
}

if (failures.length > 0) {
  console.error(`Local gate failed (${failures.length}): ${failures.join(', ')}`);
  process.exit(1);
}

console.log(`Local gate passed (${FAST_CHECKS.length} checks).`);
