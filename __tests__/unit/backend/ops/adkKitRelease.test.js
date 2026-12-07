import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import {
  KIT_UNIT_GLOBS,
  assertGroupVersion,
  assertPublishAllowed,
  buildKitSbom,
  kitFixedGroup,
  orderPackages,
  packFilename,
  resolveKitPackages,
  verifyChecksums,
  versionFromAdkTag,
  writeChecksums,
} from '../../../../tools/release/adkKitReleaseLib.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

describe('ADK kit release package list', () => {
  it('reads the single changesets fixed group and orders dependencies first', () => {
    const config = JSON.parse(fs.readFileSync(path.join(repoRoot, '.changeset/config.json'), 'utf8'));
    const names = kitFixedGroup(config);
    const packages = resolveKitPackages(repoRoot, names);
    expect(new Set(packages.map((pkg) => pkg.name))).toEqual(new Set(names));
    expect(packages.map((pkg) => pkg.name)).not.toContain('@kassis/addon-ui');
    expect(packages.map((pkg) => pkg.name)).not.toContain('@kassis/host-sdk');
    expect(packages.map((pkg) => pkg.name)).not.toContain('@kassis/agent-kit');
    expect(new Set(packages.map((pkg) => pkg.version)).size).toBe(1);
    const at = (name) => packages.findIndex((pkg) => pkg.name === name);
    expect(at('@kassis/addon-sdk')).toBeGreaterThanOrEqual(0);
    expect(at('@kassis/adk-protocol')).toBeGreaterThanOrEqual(0);
    expect(at('@kassis/addon-sdk')).toBeLessThan(at('@kassis/addon-testkit'));
    expect(at('@kassis/adk-protocol')).toBeLessThan(at('@kassis/adk-core'));
    expect(at('@kassis/addon-testkit')).toBeLessThan(at('@kassis/adk-core'));
    expect(at('@kassis/addon-testkit')).toBeLessThan(at('@kassis/addon-cli'));
  });

  it('rejects a second fixed group and a package that is not in the workspace', () => {
    expect(() => kitFixedGroup({ fixed: [['@kassis/addon-sdk'], ['@kassis/other']] })).toThrow(
      /one changesets fixed group/
    );
    expect(() => kitFixedGroup({ fixed: [[]] })).toThrow(/empty/);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adk-kit-'));
    fs.mkdirSync(path.join(root, 'packages', 'only'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'packages', 'only', 'package.json'),
      JSON.stringify({ name: '@kassis/only', version: '0.1.0' })
    );
    expect(() => resolveKitPackages(root, ['@kassis/only', '@kassis/missing'])).toThrow(
      /not found/
    );
  });

  it('orders a dependency cycle as an error and keeps an extra group member', () => {
    const row = (name, dependencies) => ({ name, version: '0.1.0', dir: name, dependencies });
    expect(() => orderPackages([row('a', ['b']), row('b', ['a'])])).toThrow(/cycle/);
    const ordered = orderPackages([
      row('@kassis/addon-sdk', []),
      row('@kassis/extra', ['@kassis/addon-sdk']),
    ]);
    expect(ordered.map((pkg) => pkg.name)).toEqual(['@kassis/addon-sdk', '@kassis/extra']);
  });
});

describe('ADK kit release tag and bundle', () => {
  it('parses adk tags and refuses a mismatched package version', () => {
    expect(versionFromAdkTag('adk/v0.1.0')).toBe('0.1.0');
    expect(versionFromAdkTag('adk/v1.2.3-rc.1')).toBe('1.2.3-rc.1');
    expect(() => versionFromAdkTag('v0.1.0')).toThrow(/not an ADK kit tag/);
    expect(() => versionFromAdkTag('adk/v1')).toThrow(/not an ADK kit tag/);
    expect(() =>
      assertGroupVersion([{ name: '@kassis/addon-sdk', version: '0.1.1' }], '0.1.0')
    ).toThrow(/0\.1\.1/);
  });

  it('writes a CycloneDX SBOM and checksums for the group', () => {
    const packages = [
      { name: '@kassis/addon-sdk', version: '0.1.0', dependencies: ['ajv'] },
      { name: '@kassis/extra', version: '0.1.0', dependencies: ['@kassis/addon-sdk'] },
    ];
    const sbom = buildKitSbom(packages, new Map([['@kassis/addon-sdk', 'ab'.repeat(32)]]));
    expect(sbom.bomFormat).toBe('CycloneDX');
    expect(sbom.components.map((item) => item.name)).toEqual([
      '@kassis/addon-sdk',
      '@kassis/extra',
    ]);
    expect(sbom.components[0].hashes).toEqual([{ alg: 'SHA-256', content: 'ab'.repeat(32) }]);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adk-checksums-'));
    try {
      fs.writeFileSync(path.join(dir, 'packs.txt'), 'tarball');
      writeChecksums(dir);
      verifyChecksums(dir);
      fs.appendFileSync(path.join(dir, 'packs.txt'), 'x');
      expect(() => verifyChecksums(dir)).toThrow(/checksum mismatch: packs.txt/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reads the filename from npm pack JSON and refuses a local publish', () => {
    const filename = packFilename(
      'npm notice\n[{"filename":"kassis-addon-sdk-0.1.0.tgz","bundled":[]}]\n'
    );
    expect(filename).toBe('kassis-addon-sdk-0.1.0.tgz');
    expect(() => assertPublishAllowed({})).toThrow(/ADK_KIT_PUBLISH/);
    expect(() => assertPublishAllowed({ ADK_KIT_PUBLISH: '1' })).toThrow(/NODE_AUTH_TOKEN/);
    expect(() =>
      assertPublishAllowed({
        ADK_KIT_PUBLISH: '1',
        GITHUB_ACTIONS: 'true',
        ACTIONS_ID_TOKEN_REQUEST_URL: 'https://example.test',
      })
    ).not.toThrow();
  });

  it('limits the release test run to kit unit tests', () => {
    expect(KIT_UNIT_GLOBS.length).toBeGreaterThan(0);
    for (const glob of KIT_UNIT_GLOBS) {
      expect(glob).not.toContain('integration');
      expect(glob).not.toContain('e2e');
      expect(glob.startsWith('__tests__/unit/')).toBe(true);
    }
  });
});

describe('ADK kit release workflow', () => {
  const workflowPath = path.join(repoRoot, '.github/workflows/release.yml');
  const text = fs.readFileSync(workflowPath, 'utf8');
  const workflow = parse(text);
  const steps = Object.values(workflow.jobs).flatMap((job) => job.steps ?? []);

  it('pins every third-party action and publishes the fixed group with provenance', () => {
    expect(workflow.on.push.branches).toEqual(['main']);
    expect(workflow.on.push.tags).toBeUndefined();
    expect(fs.existsSync(path.join(repoRoot, '.github/workflows/publish.yml'))).toBe(false);
    expect(fs.existsSync(path.join(repoRoot, '.github/workflows/adk-release.yml'))).toBe(false);
    for (const step of steps.filter((step) => step.uses && !step.uses.startsWith('./'))) {
      expect(step.uses, step.name ?? step.uses).toMatch(/@[0-9a-f]{40}( # .+)?$/);
    }
    expect(workflow.jobs.publish.environment).toBe('npm-publish');
    expect(text).toContain('secrets.COSIGN_PRIVATE_KEY');
    expect(text).toContain('secrets.COSIGN_PASSWORD');
    expect(text).toContain('deploy/release/cosign.pub');
    expect(text).toContain('checkPublishPacks.mjs');
    expect(text).toContain('adk-kit-release.mjs publish');
    expect(text).not.toContain('secrets.NPM_TOKEN');
    const publisher = fs.readFileSync(path.join(repoRoot, 'tools/release/adk-kit-release.mjs'), 'utf8');
    expect(publisher).toContain("'--provenance'");
    expect(publisher).toContain("['publish', tarball");
    expect(publisher).toContain('npmShowsVersion');
    expect(publisher).toContain('waitForRegistryVersion');
    const view = fs.readFileSync(path.join(repoRoot, 'tools/release/publishPackagesLib.mjs'), 'utf8');
    expect(view).toContain("['view',");
    expect(publisher).not.toContain("['stage', 'publish'");
    expect(text).toContain('npm install -g npm@^11.15.0');
    expect(text).not.toContain('@kassis/');
    expect(text).not.toContain('git push');
    expect(text).not.toContain('git tag');
    expect(text).not.toMatch(/npm_[A-Za-z0-9]{20,}/);
    expect(text).not.toMatch(/COSIGN_PRIVATE_KEY == ''|COSIGN_PRIVATE_KEY != ''/);
    expect(workflow.jobs.publish.permissions['id-token']).toBe('write');
    expect(workflow.jobs.publish.permissions.contents).toBe('write');
    expect(workflow.jobs.publish.permissions.actions).toBeUndefined();
    const versionStep = (workflow.jobs.version.steps ?? []).find((step) =>
      String(step.uses ?? '').startsWith('changesets/action@')
    );
    expect(versionStep.with['version-script']).toBe('npm run version-packages');
    expect(versionStep.with['pr-title']).toBe('Version Packages');
    expect(versionStep.with['commit-message']).toBe('Version Packages');
    expect(versionStep.with.version).toBeUndefined();
    expect(versionStep.with.title).toBeUndefined();
    expect(versionStep.with.commit).toBeUndefined();
  });

  it('runs kit unit tests on the unpinned tree before pin or sign', () => {
    const runs = (job) =>
      (workflow.jobs[job].steps ?? []).map((step) => step.run ?? '').filter((run) => run.length > 0);
    for (const job of ['publish', 'next']) {
      const script = runs(job).join('\n');
      const testAt = script.indexOf('adk-kit-release.mjs test');
      if (testAt < 0) {
        expect(job).toBe('next');
        continue;
      }
      const pinAt = script.indexOf('pinTemplateKitVersion.mjs');
      const signAt = script.indexOf('signCodingProfiles.mjs');
      const labAt = script.indexOf('signLabFixture.mjs');
      expect(script.indexOf('adk-kit-release.mjs build')).toBeLessThan(testAt);
      expect(testAt).toBeLessThan(pinAt);
      expect(testAt).toBeLessThan(signAt);
      expect(testAt).toBeLessThan(labAt);
      expect(script.lastIndexOf('adk-kit-release.mjs build')).toBeGreaterThan(labAt);
      const snapshotAt = script.indexOf('snapshotNext.mjs');
      if (snapshotAt >= 0) expect(testAt).toBeLessThan(snapshotAt);
    }
  });

  it('pins the addon template after the snapshot and before publish or build', () => {
    const runs = (job) =>
      (workflow.jobs[job].steps ?? []).map((step) => step.run ?? '').filter((run) => run.length > 0);
    const next = runs('next').join('\n');
    const publish = runs('publish').join('\n');
    expect(next.indexOf('snapshotNext.mjs')).toBeLessThan(next.indexOf('pinTemplateKitVersion.mjs'));
    expect(next.indexOf('pinTemplateKitVersion.mjs')).toBeLessThan(next.indexOf('publish-packages.mjs'));
    expect(publish.indexOf('pinTemplateKitVersion.mjs')).toBeLessThan(
      publish.lastIndexOf('adk-kit-release.mjs build')
    );
  });

  it('signs coding profiles with the kit publisher secret before pack', () => {
    const runs = (job) =>
      (workflow.jobs[job].steps ?? []).map((step) => step.run ?? '').filter((run) => run.length > 0);
    const next = runs('next').join('\n');
    const publish = runs('publish').join('\n');
    expect(next.indexOf('signCodingProfiles.mjs')).toBeGreaterThan(next.indexOf('pinTemplateKitVersion.mjs'));
    expect(next.indexOf('signCodingProfiles.mjs')).toBeLessThan(next.lastIndexOf('adk-kit-release.mjs build'));
    expect(next.indexOf('signLabFixture.mjs')).toBeLessThan(next.lastIndexOf('adk-kit-release.mjs build'));
    expect(next.lastIndexOf('adk-kit-release.mjs build')).toBeLessThan(next.indexOf('publish-packages.mjs'));
    expect(publish.indexOf('signCodingProfiles.mjs')).toBeLessThan(
      publish.lastIndexOf('adk-kit-release.mjs build')
    );
    expect(publish.indexOf('signLabFixture.mjs')).toBeLessThan(
      publish.lastIndexOf('adk-kit-release.mjs build')
    );
    expect(publish.lastIndexOf('adk-kit-release.mjs build')).toBeLessThan(
      publish.indexOf('checkPublishPacks.mjs')
    );
    expect(text).toContain('secrets.KIT_PUBLISHER_PRIVATE_KEY');
    expect(text).not.toMatch(/BEGIN (PRIVATE|OPENSSH)/);
  });

  it('materializes the CLI bundle before publint ignores npm scripts', () => {
    const source = fs.readFileSync(path.join(repoRoot, 'tools/release/checkPublishPacks.mjs'), 'utf8');
    expect(source).toContain('prepack.mjs');
    expect(source.indexOf('materializePackLayout')).toBeLessThan(source.indexOf("publint, ['run'"));
    expect(source).toContain('removePackLayout');
  });
});
