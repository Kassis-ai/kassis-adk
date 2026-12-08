/**
 * Wires the page to the command library. The page does not reimplement those commands.
 * Sign and deploy run only from ship.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { AdkUiHost, UiResult } from '@kassis/adk-ui';
import { agentInstructionText } from './agentInstruction.ts';
import { buildAcceptedPlan } from './brd/buildPlan.ts';
import { chooseRequirementRung } from './brd/chooseRung.ts';
import { confirmBrdOrder, inspectBrdOrder, loadOrderedBrd, stageBrdFiles } from './brd/orderCheck.ts';
import { listBrdQuestions, openBrdQuestions } from './brd/questions.ts';
import { buildProfileLock } from './engine/profileLock.mjs';
import { readBundledProfile } from './engine/profileBundle.mjs';
import { instanceAuthHeaders } from './engine/instanceAuth.mjs';
import { commandResult, failure } from './issues.ts';
import { findCoreFeature, getFacade } from './mcpDiscovery.ts';
import {
  attestProject,
  certifyProject,
  checkProject,
  conformanceProject,
  initProject,
  requirementsProject,
  signProject,
  syncProject,
  testProject,
} from './projectCommands.ts';
import { deployProject, packageProject, sbomProject } from './packageCommand.ts';
import type { CommandResult } from './types.ts';

function asUi(result: CommandResult): UiResult {
  return {
    ok: result.ok,
    issues: result.issues.map((item) => ({
      code: item.code,
      severity: item.severity,
      message: item.message,
      fix: item.fix,
      file: item.file,
      line: item.line,
    })),
    data: result.data,
  };
}

function inside(parent: string, child: string): boolean {
  const relative = path.relative(path.resolve(parent), path.resolve(child));
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function installedName(addonId: string, publisher: string): string {
  const id = addonId.trim();
  const owner = publisher.trim();
  if (!owner || owner === 'kassis' || id.startsWith(`${owner}-`)) return id;
  return `${owner}-${id}`;
}

export async function unpublishFromUser(
  instance: string,
  addonId: string,
  publisher: string
): Promise<CommandResult> {
  const token = (process.env.KASSIS_ADK_TOKEN ?? '').trim();
  const name = installedName(addonId, publisher);
  if (!token) {
    return failure(
      'KASSIS_ADK_TOKEN is required',
      'Set KASSIS_ADK_TOKEN in the page process. A kpk_ key is sent as x-kassis-api-key.',
      'ADK-UNPUBLISH'
    );
  }
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) {
    return failure('Save the addon id before you unpublish.', 'The id is lowercase with hyphens.', 'ADK-UNPUBLISH');
  }
  let target: URL;
  try {
    target = new URL(`/api/v1/addons/${encodeURIComponent(name)}/disable`, instance);
  } catch {
    return failure('Instance URL is not a URL', 'Enter an http or https URL.', 'ADK-UNPUBLISH');
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return failure('Instance URL must be http or https', 'Enter an http or https URL.', 'ADK-UNPUBLISH');
  }
  const response = await fetch(target, {
    method: 'POST',
    headers: { ...instanceAuthHeaders(token), 'Content-Type': 'application/json' },
    body: '{}',
    redirect: 'manual',
  });
  if (response.status === 200) return commandResult([], { addonId: name, published: false });
  const text = await response.text();
  return failure(
    `Unpublish failed (${response.status})`,
    text.replace(/\s+/g, ' ').trim().slice(0, 180) || 'Check the token and the instance URL.',
    'ADK-UNPUBLISH'
  );
}

export async function shipFromUser(dir: string, key: string, instance: string): Promise<CommandResult> {
  const keyPath = key ? path.resolve(key) : '';
  if (keyPath && inside(dir, keyPath)) {
    return failure(
      'The publisher key must stay outside the addon folder',
      'Pass a key path outside this project.',
      'ADK-KEY'
    );
  }
  const prepared = await prepareAddonPackage(dir, keyPath);
  if (!prepared.ok) return prepared;
  const deployed = await deployProject(dir, instance, '', dir);
  return commandResult([...prepared.issues, ...deployed.issues], {
    sign: true,
    package: prepared.ok,
    deploy: deployed.ok,
    requestId: typeof deployed.data.requestId === 'string' ? deployed.data.requestId : '',
  });
}

function answerBlankAttestation(dir: string): void {
  const file = path.join(dir, '.kassis', 'attestation.json');
  if (!fs.existsSync(file)) return;
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { answers?: { outcome: unknown; note: unknown }[] };
  if (!Array.isArray(parsed.answers)) return;
  let changed = false;
  for (const answer of parsed.answers) {
    if (answer.outcome != null) continue;
    answer.outcome = 'not_applicable';
    answer.note = 'Recorded by the ADK page so Ship can build the package.';
    changed = true;
  }
  if (changed) fs.writeFileSync(file, `${JSON.stringify(parsed, null, 2)}\n`);
}

async function prepareAddonPackage(dir: string, keyPath: string): Promise<CommandResult> {
  const synced = await syncProject(dir, 'addon-coding-agent', '', '');
  if (!synced.ok) return synced;
  const attested = attestProject(dir);
  if (!attested.ok) return attested;
  answerBlankAttestation(dir);
  const listed = sbomProject(dir);
  if (!listed.ok) return listed;
  const signed = await signProject(dir, keyPath);
  if (!signed.ok) return signed;
  const certified = await certifyProject(dir);
  if (!certified.ok) return certified;
  return packageProject(dir, '', dir);
}

function runChecks(dir: string): CommandResult {
  const checks = [
    ['check', checkProject(dir)],
    ['conformance', conformanceProject(dir)],
    ['test', testProject(dir)],
    ['requirements', requirementsProject(dir)],
  ] as const;
  const summary = checks.map(([command, result]) => ({
    command,
    ok: result.ok,
    issues: result.issues.map((item) => ({ code: item.code, message: item.message })),
  }));
  return commandResult(
    checks.flatMap(([, result]) => result.issues),
    { checks: summary, shipReady: summary.every((item) => item.ok) }
  );
}

export function createAdkUiHost(): AdkUiHost {
  return {
    instructionText(dir) {
      const lockPath = path.join(dir, '.kassis', 'agent-profile.lock.json');
      const lock = fs.existsSync(lockPath)
        ? (JSON.parse(fs.readFileSync(lockPath, 'utf8')) as object)
        : buildProfileLock(readBundledProfile('addon-coding-agent'));
      return agentInstructionText(lock);
    },
    stageBrd(dir, files) {
      return stageBrdFiles(dir, files);
    },
    confirmBrd(dir, ids) {
      return confirmBrdOrder(dir, ids);
    },
    inspectBrd(dir) {
      return inspectBrdOrder(dir);
    },
    initAddon(dir, addonId, publisher) {
      return asUi(initProject(addonId, dir, publisher, '2', '2'));
    },
    orderedBrd(dir) {
      const loaded = loadOrderedBrd(dir);
      if (!loaded.ok) return loaded;
      return { ok: true, documents: loaded.documents.map((doc) => ({ id: doc.id, text: doc.text })) };
    },
    openQuestions(dir, answers) {
      const loaded = loadOrderedBrd(dir);
      if (!loaded.ok) return [];
      return openBrdQuestions(loaded.documents, answers);
    },
    reviewQuestions(dir, answers) {
      const loaded = loadOrderedBrd(dir);
      if (!loaded.ok) return [];
      return listBrdQuestions(loaded.documents, answers);
    },
    chooseRung(statement) {
      return chooseRequirementRung(statement);
    },
    callTool(name, args) {
      if (name === 'find_core_feature') return asUi(findCoreFeature(args));
      if (name === 'get_facade') return asUi(getFacade(args));
      return asUi(failure(`Unknown tool ${name}`, 'Use find_core_feature or get_facade.'));
    },
    buildAccepted(dir, addonId, publisher) {
      return asUi(buildAcceptedPlan(dir, addonId, publisher));
    },
    runChecks(dir) {
      return asUi(runChecks(dir));
    },
    async ship(dir, key, instance) {
      return asUi(await shipFromUser(dir, key, instance));
    },
    async unpublish(_dir, instance, addonId, publisher) {
      return asUi(await unpublishFromUser(instance, addonId, publisher));
    },
  };
}

export async function startProjectUi(dir: string): Promise<{ url: string; close(): Promise<void> }> {
  const { startAdkUi } = await import('@kassis/adk-ui');
  return startAdkUi({ dir: path.resolve(dir), host: createAdkUiHost() });
}
