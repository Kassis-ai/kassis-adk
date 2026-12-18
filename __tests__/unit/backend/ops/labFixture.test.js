import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { buildCanonicalManifestString } from '../../../../packages/addon-api/src/protocol/canonicalJson.mjs';
import { computeAddonContentHash } from '../../../../packages/addon-api/src/protocol/addonContentHash.mjs';
import { packageProject } from '../../../../packages/addon-cli/src/kit/packageCommand.ts';
import { addonArchive, readStoredEntry } from '../../../../tools/release/labFixtureZip.mjs';
import {
  BLOCKED_NOTICE,
  COMMITTED_LAB_PUBLIC_KEY,
  LAB_ADDON_NAME,
  LAB_FIXTURE_SECRET,
  LAB_PUBLIC_KEY_NAME,
  LAB_STAGE_REL,
  PRODUCTION_PUBLIC_KEY,
  PRODUCTION_TRUST,
  assertDistinctFromPublisherSecret,
  assertNotProductionKey,
  blockedLabFixture,
  createSignedLabAddon,
  ed25519FromPkcs8Hex,
  resolveCommittedPublicKey,
  signAddonTree,
  signLabFixtureRelease,
} from '../../../../tools/release/labFixture.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const fixtureDir = path.join(repoRoot, '__tests__', 'fixtures', 'acme-swift-approval');
const trustPath = path.join(repoRoot, PRODUCTION_TRUST);

function stageStamp(dir) {
  if (!fs.existsSync(dir)) return 'absent';
  return fs
    .readdirSync(dir)
    .sort()
    .map((name) => {
      const stat = fs.statSync(path.join(dir, name));
      return `${name}:${stat.size}:${stat.mtimeMs}`;
    })
    .join('\n');
}

function envWithoutLabSecrets() {
  const env = {
    ...process.env,
    [LAB_FIXTURE_SECRET]: 'present-in-the-parent-and-must-be-removed',
    KIT_PUBLISHER_PRIVATE_KEY: 'present-in-the-parent-and-must-be-removed',
  };
  delete env[LAB_FIXTURE_SECRET];
  delete env.KIT_PUBLISHER_PRIVATE_KEY;
  return env;
}

function throwawayKey() {
  const { privateKey } = crypto.generateKeyPairSync('ed25519');
  const privateKeyHex = privateKey.export({ type: 'pkcs8', format: 'der' }).toString('hex');
  return { privateKeyHex, ...ed25519FromPkcs8Hex(privateKeyHex) };
}

function verifyManifest(archive, publicKeyDerHex) {
  const raw = readStoredEntry(archive, 'manifest.json');
  expect(raw).toBeTruthy();
  const manifest = JSON.parse(raw.toString('utf8'));
  const signature = manifest.signature;
  const signed = { ...manifest };
  delete signed.signature;
  const publicKey = crypto.createPublicKey({
    key: Buffer.from(publicKeyDerHex, 'hex'),
    format: 'der',
    type: 'spki',
  });
  const ok = crypto.verify(
    null,
    Buffer.from(buildCanonicalManifestString(signed)),
    publicKey,
    Buffer.from(signature, 'hex')
  );
  return { ok, manifest };
}

describe('lab reference addon', () => {
  it('prints blocked and signs nothing when the lab secret is missing', async () => {
    const env = envWithoutLabSecrets();
    expect(env[LAB_FIXTURE_SECRET]).toBeUndefined();
    expect(env.KIT_PUBLISHER_PRIVATE_KEY).toBeUndefined();
    const notice = blockedLabFixture(env);
    expect(notice?.blocked).toBe(true);
    expect(notice?.notice).toBe(BLOCKED_NOTICE);
    expect(notice?.notice).toContain('blocked');
    expect(notice?.notice).not.toContain('KIT_PUBLISHER_PRIVATE_KEY is unset');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-blocked-'));
    try {
      const released = await signLabFixtureRelease({ repoRoot: root, env });
      expect(released.blocked).toBe(true);
      expect(fs.existsSync(path.join(root, LAB_STAGE_REL))).toBe(false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
    const stage = path.join(repoRoot, LAB_STAGE_REL);
    const before = stageStamp(stage);
    const ran = spawnSync(process.execPath, ['tools/release/signLabFixture.mjs'], {
      cwd: repoRoot,
      env,
      encoding: 'utf8',
    });
    expect(ran.status).toBe(0);
    expect(ran.stdout).toContain('blocked');
    expect(ran.stdout).not.toContain('Signed ');
    expect(stageStamp(stage)).toBe(before);
  });

  it('signs a throwaway copy and leaves the production trust file unchanged', async () => {
    const beforeTrust = fs.readFileSync(trustPath);
    const beforeManifest = fs.readFileSync(path.join(fixtureDir, 'manifest.json'));
    const key = throwawayKey();
    const trust = JSON.parse(beforeTrust.toString('utf8'));
    expect(JSON.stringify(trust)).not.toContain(key.fingerprint);
    expect(JSON.stringify(trust)).not.toContain(key.publicKeyDerHex);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-release-'));
    fs.mkdirSync(path.dirname(path.join(root, PRODUCTION_TRUST)), { recursive: true });
    fs.mkdirSync(path.dirname(path.join(root, PRODUCTION_PUBLIC_KEY)), { recursive: true });
    fs.copyFileSync(trustPath, path.join(root, PRODUCTION_TRUST));
    fs.copyFileSync(path.join(repoRoot, PRODUCTION_PUBLIC_KEY), path.join(root, PRODUCTION_PUBLIC_KEY));
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-sign-'));
    try {
      const signed = await createSignedLabAddon({
        fixtureDir,
        privateKeyHex: key.privateKeyHex,
        workDir: work,
      });
      expect(fs.existsSync(path.join(work, 'lab-publisher.key'))).toBe(false);
      expect(await computeAddonContentHash(signed.addonDir)).toBe(
        JSON.parse(fs.readFileSync(path.join(signed.addonDir, 'manifest.json'), 'utf8')).contentHash
      );
      const verified = verifyManifest(signed.archive, key.publicKeyDerHex);
      expect(verified.ok).toBe(true);
      for (const entry of [verified.manifest.entrypoints.main, verified.manifest.contributions.mcp.entry,
        'frontend/dist/' + verified.manifest.ui.entryFile]) {
        expect(readStoredEntry(signed.archive, entry)).toEqual(fs.readFileSync(path.join(signed.addonDir, entry)));
      }
      expect(verified.manifest.uiContentHash).toMatch(/^sha256-/);
      expect(verified.manifest.signing.keyId).toBe(key.fingerprint);
      expect(readStoredEntry(signed.archive, 'sbom.json')).toBeTruthy();
      const released = await signLabFixtureRelease({
        repoRoot: root,
        fixtureDir,
        env: { [LAB_FIXTURE_SECRET]: key.privateKeyHex, KIT_PUBLISHER_PRIVATE_KEY: throwawayKey().privateKeyHex },
      });
      expect(released.blocked).toBe(false);
      if (released.blocked) return;
      expect(released.fingerprint).toBe(key.fingerprint);
      const stagedKey = fs.readFileSync(path.join(root, LAB_STAGE_REL, LAB_PUBLIC_KEY_NAME), 'utf8');
      expect(stagedKey).toBe(`${key.publicKeyDerHex}\n`);
      expect(fs.existsSync(path.join(root, LAB_STAGE_REL, LAB_ADDON_NAME))).toBe(true);
      expect(fs.readFileSync(path.join(root, PRODUCTION_TRUST)).equals(beforeTrust)).toBe(true);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
      fs.rmSync(work, { recursive: true, force: true });
    }
    expect(fs.readFileSync(trustPath).equals(beforeTrust)).toBe(true);
    expect(fs.readFileSync(path.join(fixtureDir, 'manifest.json')).equals(beforeManifest)).toBe(true);
  });

  it('refuses the production publisher key and a mismatched committed public key', async () => {
    const key = throwawayKey();
    const trust = JSON.parse(fs.readFileSync(trustPath, 'utf8'));
    const productionPublicHex = fs.readFileSync(path.join(repoRoot, PRODUCTION_PUBLIC_KEY), 'utf8');
    expect(key.publicKeyDerHex).not.toBe(productionPublicHex.trim());
    expect(() =>
      assertNotProductionKey({
        publicKeyDerHex: key.publicKeyDerHex,
        fingerprint: key.fingerprint,
        trust,
        productionPublicHex: key.publicKeyDerHex,
      })
    ).toThrow(/production kit publisher key/);
    expect(() =>
      assertNotProductionKey({
        publicKeyDerHex: key.publicKeyDerHex,
        fingerprint: key.fingerprint,
        trust: { keys: [{ fingerprint: key.fingerprint, publicKeyDerHex: 'aa' }] },
        productionPublicHex,
      })
    ).toThrow(/publisher-trust.json/);
    expect(() => assertDistinctFromPublisherSecret(key.privateKeyHex, key.privateKeyHex)).toThrow(
      /KIT_PUBLISHER_PRIVATE_KEY/
    );
    expect(() => resolveCommittedPublicKey(key.publicKeyDerHex, 'abcd')).toThrow(
      new RegExp(COMMITTED_LAB_PUBLIC_KEY.replaceAll('/', '\\/'))
    );
    expect(resolveCommittedPublicKey(key.publicKeyDerHex, `${key.publicKeyDerHex}\n`)).toBe(
      key.publicKeyDerHex
    );
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-committed-'));
    try {
      fs.mkdirSync(path.dirname(path.join(root, PRODUCTION_TRUST)), { recursive: true });
      fs.mkdirSync(path.dirname(path.join(root, PRODUCTION_PUBLIC_KEY)), { recursive: true });
      fs.mkdirSync(path.dirname(path.join(root, COMMITTED_LAB_PUBLIC_KEY)), { recursive: true });
      fs.copyFileSync(trustPath, path.join(root, PRODUCTION_TRUST));
      fs.copyFileSync(path.join(repoRoot, PRODUCTION_PUBLIC_KEY), path.join(root, PRODUCTION_PUBLIC_KEY));
      fs.writeFileSync(path.join(root, COMMITTED_LAB_PUBLIC_KEY), `${'ab'.repeat(44)}\n`);
      await expect(
        signLabFixtureRelease({
          repoRoot: root,
          fixtureDir,
          env: { [LAB_FIXTURE_SECRET]: key.privateKeyHex },
        })
      ).rejects.toThrow(new RegExp(COMMITTED_LAB_PUBLIC_KEY.replaceAll('/', '\\/')));
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('matches the kassis-addon package zip once certify evidence is present', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-zip-'));
    const addonDir = path.join(root, 'probe');
    fs.mkdirSync(addonDir);
    fs.writeFileSync(path.join(addonDir, 'package.json'), '{"name":"probe","version":"0.0.1"}\n');
    fs.writeFileSync(path.join(addonDir, 'payload.txt'), 'lab\n');
    fs.writeFileSync(
      path.join(addonDir, 'manifest.json'),
      `${JSON.stringify({ manifestVersion: 1, id: 'probe', version: '0.0.1', publisher: 'acme' }, null, 2)}\n`
    );
    const key = throwawayKey();
    try {
      await signAddonTree(addonDir, key.privateKeyHex);
      const manifest = JSON.parse(fs.readFileSync(path.join(addonDir, 'manifest.json'), 'utf8'));
      const evidence = path.join(addonDir, '.kassis', 'evidence');
      fs.mkdirSync(evidence, { recursive: true });
      fs.writeFileSync(
        path.join(evidence, 'checks.json'),
        `${JSON.stringify({ contentHash: manifest.contentHash, checks: [{ id: 'probe', exitCode: 0 }] }, null, 2)}\n`
      );
      fs.writeFileSync(path.join(addonDir, '.kassis', 'attestation.json'), '{}\n');
      fs.writeFileSync(path.join(addonDir, '.kassis', 'agent-profile.lock.json'), '{}\n');
      const packed = await packageProject(addonDir, path.join(root, 'probe-0.0.1.addon'), root);
      expect(packed.ok, JSON.stringify(packed.issues)).toBe(true);
      const official = fs.readFileSync(path.join(root, 'probe-0.0.1.addon'));
      expect(await addonArchive(addonDir)).toEqual(official);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('keeps the lab step off the production publisher secret in both release jobs', () => {
    const workflow = parse(fs.readFileSync(path.join(repoRoot, '.github/workflows/release.yml'), 'utf8'));
    const build = fs.readFileSync(path.join(repoRoot, 'packages/addon-testkit/build.mjs'), 'utf8');
    expect(build).toContain("'lab-fixture'");
    expect(build).toContain(LAB_ADDON_NAME);
    expect(build).toContain(LAB_PUBLIC_KEY_NAME);
    for (const name of ['next', 'publish']) {
      const steps = workflow.jobs[name].steps.filter((step) =>
        String(step.run ?? '').includes('signLabFixture.mjs')
      );
      expect(steps).toHaveLength(1);
      expect(steps[0].env[LAB_FIXTURE_SECRET]).toContain(LAB_FIXTURE_SECRET);
      expect(steps[0].env.KIT_PUBLISHER_PRIVATE_KEY).toBeUndefined();
    }
    const publisherSteps = workflow.jobs.publish.steps.filter((step) =>
      String(step.run ?? '').includes('signCodingProfiles.mjs')
    );
    expect(publisherSteps[0].env.KIT_PUBLISHER_PRIVATE_KEY).toContain('KIT_PUBLISHER_PRIVATE_KEY');
  });
});
