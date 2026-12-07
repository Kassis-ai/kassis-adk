import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { snapshotVersion } from '../../../../tools/release/snapshotNext.mjs';
import {
  FALLBACK_PUBLISH_ORDER,
  NPM_TOKEN_HELP,
  formatSummaryTable,
  githubActionsProvenance,
  backoffMs,
  latestTagRepair,
  npmPublishFailure,
  parsePublishArgs,
  REGISTRY_VISIBILITY_BUDGET_MS,
  registryLagLine,
  resolveAuth,
  selectPackages,
  waitForRegistryVersion,
} from '../../../../tools/release/publishPackagesLib.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

describe('publish-packages helpers', () => {
  it('parses CLI flags', () => {
    expect(parsePublishArgs(['--dry-run', '--tag=next', '--only=@kassis/a,@kassis/b'])).toEqual({
      dryRun: true,
      only: ['@kassis/a', '@kassis/b'],
      tag: 'next',
      otp: null,
      skipPreflight: false,
    });
    expect(parsePublishArgs(['--otp=123456']).otp).toBe('123456');
    expect(() => parsePublishArgs(['--otp=abc'])).toThrow(/6–8 digit/);
  });

  it('orders workspace packages like the dependency graph', () => {
    const names = selectPackages(repoRoot, null).map((pkg) => pkg.name);
    expect(names).toEqual(FALLBACK_PUBLISH_ORDER);
    const at = (name) => names.indexOf(name);
    expect(at('@kassis/addon-api')).toBeLessThan(at('@kassis/adk-protocol'));
    expect(at('@kassis/addon-api')).toBeLessThan(at('@kassis/mcp-contract'));
    expect(at('@kassis/addon-sdk')).toBeLessThan(at('@kassis/addon-testkit'));
    expect(at('@kassis/adk-protocol')).toBeLessThan(at('@kassis/adk-core'));
  });

  it('requires NPM_TOKEN unless dry-run, otp, or GitHub OIDC', () => {
    const prev = { ...process.env };
    try {
      delete process.env.GITHUB_ACTIONS;
      delete process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
      delete process.env.NPM_TOKEN;
      delete process.env.NODE_AUTH_TOKEN;
      expect(resolveAuth(true, null)).toEqual({ token: null, userconfig: null, usedOtp: false });
      expect(resolveAuth(false, '123456')).toEqual({ token: null, userconfig: null, usedOtp: true });
      expect(() => resolveAuth(false, null)).toThrow(NPM_TOKEN_HELP.split('\n')[0]);
      process.env.GITHUB_ACTIONS = 'true';
      process.env.ACTIONS_ID_TOKEN_REQUEST_URL = 'https://example.test';
      expect(resolveAuth(false, null)).toEqual({ token: null, userconfig: null, usedOtp: false });
    } finally {
      process.env.GITHUB_ACTIONS = prev.GITHUB_ACTIONS;
      process.env.ACTIONS_ID_TOKEN_REQUEST_URL = prev.ACTIONS_ID_TOKEN_REQUEST_URL;
      if (prev.NPM_TOKEN === undefined) delete process.env.NPM_TOKEN;
      else process.env.NPM_TOKEN = prev.NPM_TOKEN;
      if (prev.NODE_AUTH_TOKEN === undefined) delete process.env.NODE_AUTH_TOKEN;
      else process.env.NODE_AUTH_TOKEN = prev.NODE_AUTH_TOKEN;
    }
  });

  it('formats a summary table', () => {
    const table = formatSummaryTable([
      { name: '@kassis/adk-protocol', status: 'skipped', detail: '0.2.0' },
    ]);
    expect(table).toContain('@kassis/adk-protocol');
    expect(table).toContain('skipped');
  });

  it('detects GitHub Actions OIDC for provenance', () => {
    const prev = { ...process.env };
    try {
      delete process.env.GITHUB_ACTIONS;
      expect(githubActionsProvenance()).toBe(false);
      process.env.GITHUB_ACTIONS = 'true';
      process.env.ACTIONS_ID_TOKEN_REQUEST_URL = 'https://example.test';
      expect(githubActionsProvenance()).toBe(true);
    } finally {
      process.env.GITHUB_ACTIONS = prev.GITHUB_ACTIONS;
      process.env.ACTIONS_ID_TOKEN_REQUEST_URL = prev.ACTIONS_ID_TOKEN_REQUEST_URL;
    }
  });

  it('builds a next snapshot that cannot be the stable version', () => {
    expect(snapshotVersion('0.2.0', 'abcdef1234567890')).toBe('0.2.0-next-abcdef123456');
    expect(snapshotVersion('0.2.0-next-oldsha', 'abcdef1234567890')).toBe('0.2.0-next-abcdef123456');
    expect(() => snapshotVersion('0.2.0', 'not-a-sha')).toThrow(/sha/);
  });

  it('puts latest back when a next publish took it', () => {
    expect(latestTagRepair('0.2.0', '0.2.0-next-abc', '0.2.0-next-abc', 'next')).toEqual({
      action: 'restore',
      version: '0.2.0',
    });
    expect(latestTagRepair('', '0.2.0-next-abc', '0.2.0-next-abc', 'next')).toEqual({
      action: 'remove',
    });
    expect(latestTagRepair('0.2.0', '0.2.0', '0.2.0-next-abc', 'next')).toEqual({ action: 'none' });
    expect(latestTagRepair('0.2.0', '0.2.0', '0.2.0', 'next')).toEqual({ action: 'none' });
    expect(latestTagRepair('', '0.2.0', '0.2.0', 'latest')).toEqual({ action: 'none' });
  });

  it('treats a non-zero npm publish exit as the failure and keeps its output', () => {
    expect(npmPublishFailure(0, '+ @kassis/addon-api@0.3.0\n', '')).toBe('');
    const failure = npmPublishFailure(1, '', 'npm error code ENEEDAUTH\nnpm error need auth');
    expect(failure).toContain('npm publish failed (1)');
    expect(failure).toContain('ENEEDAUTH');
    expect(npmPublishFailure(null, '', '')).toContain('signal');
  });

  it('retries registry visibility with backoff before failing', () => {
    expect(REGISTRY_VISIBILITY_BUDGET_MS).toBeGreaterThanOrEqual(180_000);
    let spent = 0;
    let attempt = 1;
    while (spent + backoffMs(attempt) <= REGISTRY_VISIBILITY_BUDGET_MS && attempt < 30) {
      spent += backoffMs(attempt);
      attempt += 1;
    }
    expect(spent).toBeGreaterThanOrEqual(180_000);
    let clock = 0;
    /** @type {number[]} */
    const waits = [];
    let probes = 0;
    const lines = [];
    const seen = waitForRegistryVersion('pkg@1.2.3', () => {
      probes += 1;
      return clock >= 6_000;
    }, {
      budgetMs: 20_000,
      now: () => clock,
      sleep: (ms) => {
        waits.push(ms);
        clock += ms;
      },
      write: (line) => lines.push(line),
    });
    expect(seen).toBe(true);
    expect(probes).toBe(3);
    expect(waits).toEqual([2_000, 4_000]);
    expect(lines[0]).toContain('registry lag');
    let ticks = 0;
    const missed = waitForRegistryVersion('pkg@1.2.3', () => false, {
      budgetMs: 3_000,
      now: () => (ticks++ === 0 ? 0 : 3_000),
      sleep: () => {
        throw new Error('must not sleep once the budget is spent');
      },
      write: () => {},
    });
    expect(missed).toBe(false);
  });

  it('warns when a next publish is still invisible and fails other tags', () => {
    const next = registryLagLine('next', '@kassis/addon-testkit@0.3.0-next-abc');
    expect(next.warning).toBe(true);
    expect(next.text).toContain('::warning::');
    expect(next.text).toContain('addon-testkit');
    expect(next.text).toContain('npm publish exited 0');
    const latest = registryLagLine('latest', '@kassis/addon-testkit@0.3.0');
    expect(latest.warning).toBe(false);
    expect(latest.text).not.toContain('::warning::');
    expect(latest.text).toContain('@kassis/addon-testkit@0.3.0');
  });

  it('publishes the next channel without moving latest', () => {
    const text = fs.readFileSync(path.join(repoRoot, '.github/workflows/release.yml'), 'utf8');
    const workflow = parse(text);
    const runs = (workflow.jobs.next.steps ?? []).map((step) => step.run ?? '').join('\n');
    expect(workflow.jobs.next.environment).toBeUndefined();
    expect(runs).toContain('snapshotNext.mjs');
    expect(runs).toContain('--tag=next');
    expect(runs).not.toContain('--tag=latest');
    expect(text).not.toContain('@kassis/');
  });

  it('documents the release workflow', () => {
    const doc = fs.readFileSync(path.join(repoRoot, 'docs/publishing.md'), 'utf8');
    const workflow = fs.readFileSync(path.join(repoRoot, '.github/workflows/release.yml'), 'utf8');
    expect(doc).toContain('Bypass two-factor authentication');
    expect(doc).toContain('publish:packages:dry');
    expect(doc).toContain('release.yml');
    expect(doc).toContain('npm-publish');
    expect(workflow).toContain('environment: npm-publish');
    expect(workflow).toContain('workflow_dispatch:');
    const parsed = parse(workflow);
    expect(String(parsed.jobs.next.if)).toContain("github.event_name == 'push'");
    expect(String(parsed.jobs.next.if)).not.toContain('Version Packages');
    expect(String(parsed.jobs.version.if)).toContain("github.event_name == 'push'");
    expect(String(parsed.jobs.version.if)).toContain('Version Packages');
    expect(String(parsed.jobs.publish.if)).toContain('workflow_dispatch');
    expect(String(parsed.jobs.next.if)).not.toContain('workflow_dispatch');
    expect(parsed.jobs.publish.environment).toBe('npm-publish');
  });
});