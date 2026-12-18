#!/usr/bin/env node
/**
 * kassis-addon command line. Argument parsing and printing live here.
 * Command work is in this package. It does not print or exit.
 */
import path from 'node:path';
import { parseArgs } from 'node:util';
import { cliVersion } from '../issues.ts';
import { helpText } from './cliHelp.mjs';
import { runCommand } from '../runCommand.ts';
const COMMANDS = [
  'init',
  'build',
  'check',
  'conformance',
  'test',
  'dev',
  'migrate',
  'doctor',
  'requirements',
  'plan',
  'budgets',
  'engineering',
  'pack',
  'package',
  'sbom',
  'deploy',
  'status',
  'rollback',
  'sign',
  'keys',
  'certify',
  'attest',
  'explain',
  'sync',
  'rules',
  'scaffold',
  'ui',
];


function textValue(values, name) {
  const value = values[name];
  return typeof value === 'string' ? value : '';
}

function printIssues(issues) {
  for (const issue of issues) {
    process.stderr.write(`${issue.code} ${issue.message}\n`);
    if (issue.fix) process.stderr.write(`  ${issue.fix}\n`);
  }
}

function printStatus(installations) {
  if (!Array.isArray(installations) || installations.length === 0) {
    process.stdout.write('No installations\n');
    return;
  }
  for (const row of installations) {
    if (!row || typeof row !== 'object') continue;
    const id = typeof row.id === 'string' ? row.id : '';
    if (!id) continue;
    const version = typeof row.activeVersion === 'string' ? row.activeVersion : '-';
    const publisher = typeof row.publisher === 'string' ? row.publisher : '-';
    process.stdout.write(`${id} ${version} ${publisher}\n`);
    if (!Array.isArray(row.pendingVersions)) continue;
    for (const pending of row.pendingVersions) {
      if (typeof pending === 'string') process.stdout.write(`pending ${pending}\n`);
    }
  }
}

function printLines(value) {
  if (!Array.isArray(value)) return;
  for (const line of value) {
    if (typeof line === 'string') process.stdout.write(`${line}\n`);
  }
}

function printSuccess(command, data) {
  if (command === 'init' && typeof data.dir === 'string') process.stdout.write(`${data.dir}\n`);
  if (
    (command === 'attest' || command === 'sync' || command === 'keys') &&
    typeof data.path === 'string'
  ) {
    process.stdout.write(`${data.path}\n`);
  }
  if (command === 'pack' && typeof data.out === 'string') process.stdout.write(`${data.out}\n`);
  if (command === 'package' && typeof data.path === 'string' && typeof data.sha256 === 'string') {
    process.stdout.write(`${data.path}\n${data.sha256}\n`);
  }
  if (command === 'deploy' && typeof data.requestId === 'string')
    process.stdout.write(`${data.requestId}\n`);
  if (command === 'status') printStatus(data.installations);
  if (command === 'rollback') {
    if (data.outcome === 'held' && typeof data.requestId === 'string' && data.requestId) {
      process.stdout.write(`${data.requestId}\n`);
    } else if (
      data.outcome === 'switched' &&
      typeof data.addonId === 'string' &&
      typeof data.version === 'string'
    ) {
      process.stdout.write(`${data.addonId} ${data.version}\n`);
    }
  }
  if (command === 'rules') printLines(data.files);
  if (command === 'keys' && typeof data.fingerprint === 'string') {
    process.stdout.write(`${data.fingerprint}\n${data.publicKey}\n${data.file}\n`);
  }
  if (command === 'keys' && typeof data.response === 'string')
    process.stdout.write(`${data.response}\n`);
  if (command === 'explain') process.stdout.write(`${data.message}\n${data.fix}\n`);
  if (command === 'certify' && typeof data.runId === 'string')
    process.stdout.write(`${data.runId}\n`);
  if (command === 'plan' && typeof data.requirementCount === 'number') {
    const unmapped = Array.isArray(data.unmapped) ? data.unmapped : [];
    process.stdout.write(`Requirements ${data.requirementCount} unmapped ${unmapped.length}\n`);
    for (const id of unmapped) process.stdout.write(`unmapped ${id}\n`);
    const split = data.split && typeof data.split === 'object' ? data.split : {};
    const parts = ['configuration', 'extension-point', 'facade', 'own-code', 'gap'].map(
      (rung) => `${rung}=${typeof split[rung] === 'number' ? split[rung] : 0}`
    );
    process.stdout.write(`split ${parts.join(' ')}\n`);
  }
  if (command === 'requirements' && typeof data.mustCount === 'number') {
    const untraced = Array.isArray(data.untraced) ? data.untraced : [];
    process.stdout.write(`Must ${data.mustCount} untraced ${untraced.length}\n`);
    for (const id of untraced) process.stdout.write(`untraced ${id}\n`);
  }
  if (command === 'budgets' && typeof data.overageCount === 'number') {
    process.stdout.write(`Overages ${data.overageCount}\n`);
    const overages = Array.isArray(data.overages) ? data.overages : [];
    for (const row of overages) {
      if (!row || typeof row !== 'object') continue;
      const metric = typeof row.metric === 'string' ? row.metric : '?';
      const count = typeof row.count === 'number' ? row.count : '?';
      const limit = typeof row.limit === 'number' ? row.limit : '?';
      const reason = typeof row.reason === 'string' ? row.reason : '(no reason)';
      process.stdout.write(`${metric} ${count}/${limit} ${reason}\n`);
    }
  }
  if (command === 'engineering' && Array.isArray(data.failedChecks)) {
    process.stdout.write(`Failed ${data.failedChecks.length}\n`);
    for (const id of data.failedChecks) process.stdout.write(`${id}\n`);
  }
  if (command === 'doctor') {
    process.stdout.write(`Node ${data.nodeVersion}\n`);
    process.stdout.write(
      data.registryOk ? 'Registry reachable\n' : 'Registry not reachable\n'
    );
    process.stdout.write(`Signing keys ${data.signingKeys}\n`);
    process.stdout.write(
      data.instanceReachable ? `Instance ${data.instanceUrl}\n` : 'Instance not reachable\n'
    );
    const range = data.hostApiRange ? data.hostApiRange : '(no manifest)';
    process.stdout.write(`hostApi ${data.hostApiVersion} ${range}\n`);
    if (data.requirementsScan === true) {
      process.stdout.write(
        `tier ${data.addonTier} refusals ${typeof data.tierRefusals === 'number' ? data.tierRefusals : 0}\n`
      );
    }
  }
  if (command === 'migrate') {
    printLines(data.lines);
    printLines(data.applied);
    printLines(data.problems);
    printLines(
      Array.isArray(data.claimed) ? data.claimed.map((name) => `claimed ${name}`) : undefined
    );
    if (typeof data.reverted === 'string') {
      process.stdout.write(data.reverted ? `reverted ${data.reverted}\n` : 'Nothing to revert\n');
    }
  }
}

try {
  const parsed = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    strict: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean' },
      json: { type: 'boolean' },
      requirements: { type: 'boolean' },
      id: { type: 'string' },
      dir: { type: 'string' },
      publisher: { type: 'string' },
      tier: { type: 'string' },
      rung: { type: 'string' },
      only: { type: 'string' },
      out: { type: 'string' },
      key: { type: 'string' },
      from: { type: 'string' },
      profile: { type: 'string' },
      instance: { type: 'string' },
      image: { type: 'string' },
      target: { type: 'string' },
      name: { type: 'string' },
      kind: { type: 'string' },
    },
  });

  const command = parsed.positionals[0] ?? '';
  if (parsed.values.help) {
    process.stdout.write(helpText(command));
    process.exit(0);
  }
  if (parsed.values.version) {
    process.stdout.write(`kassis-addon ${cliVersion()}\n`);
    process.exit(0);
  }
  if (!COMMANDS.includes(command)) {
    process.stderr.write(helpText(''));
    process.exit(1);
  }
  if (command === 'ui') {
    const requested = textValue(parsed.values, 'dir') || parsed.positionals[1] || '';
    const { startProjectUi } = await import('../uiHost.ts');
    const started = await startProjectUi(path.resolve(process.cwd(), requested || '.'));
    process.stdout.write(`${started.url}\n`);
    await new Promise(() => {});
  }

  const json = parsed.values.json === true;
  const result = await runCommand({
    command,
    subcommand: parsed.positionals[1] ?? '',
    positional: parsed.positionals[1] ?? '',
    positional2: parsed.positionals[2] ?? '',
    cwd: process.cwd(),
    imageFlag: typeof parsed.values.image === 'string' ? parsed.values.image : undefined,
    followLogs: command === 'dev' && !json,
    requirements: parsed.values.requirements === true,
    onLog: json
      ? undefined
      : (event) => {
          const stream = event.stream === 'stderr' ? process.stderr : process.stdout;
          stream.write(event.text);
        },
    flags: {
      id: textValue(parsed.values, 'id'),
      dir: textValue(parsed.values, 'dir'),
      publisher: textValue(parsed.values, 'publisher'),
      tier: textValue(parsed.values, 'tier'),
      rung: textValue(parsed.values, 'rung'),
      only: textValue(parsed.values, 'only'),
      out: textValue(parsed.values, 'out'),
      key: textValue(parsed.values, 'key'),
      from: textValue(parsed.values, 'from'),
      profile: textValue(parsed.values, 'profile'),
      instance: textValue(parsed.values, 'instance'),
      target: textValue(parsed.values, 'target'),
      name: textValue(parsed.values, 'name'),
      kind: textValue(parsed.values, 'kind'),
    },
  });

  if (json) {
    process.stdout.write(`${JSON.stringify(result)}\n`);
    if (command === 'certify' && typeof result.data.runId === 'string' && result.data.runId) {
      process.stdout.write(`${result.data.runId}\n`);
    }
  } else {
    if (!result.ok) printIssues(result.issues);
    else printSuccess(command, result.data);
  }
  // Let Node drain piped JSON before the process exits.
  process.exitCode = result.ok ? 0 : 1;
} catch (error) {
  const message = error instanceof Error ? error.message : 'command failed';
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}
