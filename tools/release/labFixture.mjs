/**
 * Sign the acme-swift-approval fixture with the lab-only publisher key.
 * The production kit publisher key and publisher-trust.json are not used
 * and are not modified. A missing KIT_LAB_FIXTURE_PRIVATE_KEY does not
 * fail the release: the caller prints a blocked notice and continues.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { writeAddonSbom } from '../../packages/addon-cli/src/kit/engine/addonSbom.mjs';
import { signManifestFile } from '../../packages/addon-cli/src/kit/engine/signManifest.mjs';
import { addonArchive } from './labFixtureZip.mjs';

export const LAB_FIXTURE_SECRET = 'KIT_LAB_FIXTURE_PRIVATE_KEY';
export const LAB_STAGE_REL = 'dist/lab-fixture';
export const LAB_ADDON_NAME = 'acme-swift-approval.addon';
export const LAB_PUBLIC_KEY_NAME = 'lab-publisher.pub';
export const COMMITTED_LAB_PUBLIC_KEY = 'packages/addon-testkit/fixtures/lab-publisher.pub';
export const PRODUCTION_TRUST = 'packages/addon-api/trust/publisher-trust.json';
export const PRODUCTION_PUBLIC_KEY = 'packages/addon-api/keys/addon_verification_public.key';

export const BLOCKED_NOTICE = [
  'blocked: KIT_LAB_FIXTURE_PRIVATE_KEY is unset.',
  'The lab reference addon was not signed.',
  'The rest of the release continues.',
  'Needs Joe: generate a lab-only Ed25519 key, set KIT_LAB_FIXTURE_PRIVATE_KEY to its PKCS8 DER hex,',
  'and commit packages/addon-testkit/fixtures/lab-publisher.pub.',
  'Do not add that key to publisher-trust.json and do not use KIT_PUBLISHER_PRIVATE_KEY.',
].join(' ');

const FIXTURE_REL = path.join('__tests__', 'fixtures', 'acme-swift-approval');

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {{ blocked: true, notice: string } | null}
 */
export function blockedLabFixture(env = process.env) {
  const hex = String(env[LAB_FIXTURE_SECRET] ?? '').trim();
  if (hex) return null;
  return { blocked: true, notice: BLOCKED_NOTICE };
}

/**
 * @param {string} hex
 */
export function ed25519FromPkcs8Hex(hex) {
  const key = crypto.createPrivateKey({
    key: Buffer.from(hex.trim(), 'hex'),
    format: 'der',
    type: 'pkcs8',
  });
  if (key.asymmetricKeyType !== 'ed25519') {
    throw new Error(`${LAB_FIXTURE_SECRET} must be an Ed25519 PKCS8 DER hex key`);
  }
  const publicDer = crypto.createPublicKey(key).export({ type: 'spki', format: 'der' });
  return {
    publicKeyDerHex: publicDer.toString('hex'),
    fingerprint: crypto.createHash('sha256').update(publicDer).digest('hex'),
  };
}

/**
 * @param {{ publicKeyDerHex: string, fingerprint: string, trust: { keys?: { publicKeyDerHex?: string, fingerprint?: string }[] }, productionPublicHex: string }} input
 */
export function assertNotProductionKey(input) {
  const derived = input.publicKeyDerHex.toLowerCase();
  const fingerprint = input.fingerprint.toLowerCase();
  if (derived === input.productionPublicHex.trim().toLowerCase()) {
    throw new Error('Refusing to sign the lab fixture with the production kit publisher key');
  }
  for (const row of input.trust.keys ?? []) {
    const rowHex = String(row.publicKeyDerHex ?? '').toLowerCase();
    const rowFingerprint = String(row.fingerprint ?? '').toLowerCase();
    if (rowHex === derived || rowFingerprint === fingerprint) {
      throw new Error('Refusing to sign the lab fixture with a key listed in publisher-trust.json');
    }
  }
}

/**
 * @param {string} labPrivateHex
 * @param {string | undefined} publisherSecret
 */
export function assertDistinctFromPublisherSecret(labPrivateHex, publisherSecret) {
  const other = String(publisherSecret ?? '').trim();
  if (!other) return;
  if (other.toLowerCase() === labPrivateHex.trim().toLowerCase()) {
    throw new Error('Refusing to sign the lab fixture with KIT_PUBLISHER_PRIVATE_KEY');
  }
  try {
    const publisher = ed25519FromPkcs8Hex(other);
    const lab = ed25519FromPkcs8Hex(labPrivateHex);
    if (publisher.publicKeyDerHex === lab.publicKeyDerHex) {
      throw new Error('Refusing to sign the lab fixture with KIT_PUBLISHER_PRIVATE_KEY');
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Refusing')) throw error;
  }
}

/**
 * @param {string} derivedHex
 * @param {string | null} committedText
 * @returns {string}
 */
export function resolveCommittedPublicKey(derivedHex, committedText) {
  if (committedText == null) return derivedHex;
  const committed = committedText.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(committed)) {
    throw new Error(`${COMMITTED_LAB_PUBLIC_KEY} is not an SPKI DER hex public key`);
  }
  if (committed !== derivedHex.toLowerCase()) {
    throw new Error(`${COMMITTED_LAB_PUBLIC_KEY} does not match ${LAB_FIXTURE_SECRET}`);
  }
  return committed;
}

/**
 * @param {string} source
 * @param {string} destination
 */
export function copyLabFixture(source, destination) {
  fs.cpSync(source, destination, {
    recursive: true,
    filter(from) {
      const base = path.basename(from);
      if (base === 'node_modules' || base === '.kassis' || base === 'sbom.json') return false;
      if (base === 'dist' && path.basename(path.dirname(from)) !== 'frontend') return false;
      if (from.includes(`${path.sep}frontend${path.sep}dist`)) return false;
      if (base.endsWith('.addon') || base.endsWith('.key')) return false;
      return true;
    },
  });
}

/**
 * @param {string} addonDir
 * @param {string} privateKeyHex
 */
export async function signAddonTree(addonDir, privateKeyHex) {
  const keyPath = path.join(path.dirname(addonDir), 'lab-publisher.key');
  fs.writeFileSync(keyPath, `${privateKeyHex.trim()}\n`, { encoding: 'utf8', mode: 0o600 });
  try {
    writeAddonSbom(addonDir);
    await signManifestFile(path.join(addonDir, 'manifest.json'), keyPath);
  } finally {
    fs.rmSync(keyPath, { force: true });
  }
}

/**
 * @param {{ fixtureDir: string, privateKeyHex: string, workDir: string }} input
 */
export async function createSignedLabAddon(input) {
  const addonDir = path.join(input.workDir, 'acme-swift-approval');
  copyLabFixture(input.fixtureDir, addonDir);
  // Compile from the clean copy without loading addon code or a Vite config in the signing process.
  for (const [entry, outfile, platform] of [
    ['src/server/index.ts', 'dist/server/index.js', 'node'],
    ['src/mcp/contribution.ts', 'dist/mcp/contribution.js', 'node'],
    ['src/ui/index.ts', 'frontend/dist/index.js', 'browser'],
  ]) {
    await build({
      absWorkingDir: addonDir, entryPoints: [entry], outfile,
      bundle: true, format: 'esm', target: 'es2022', jsx: 'automatic',
      platform: platform === 'node' ? 'node' : 'browser',
      external: ['@kassis/*', 'react', 'react-dom'],
    });
  }
  await signAddonTree(addonDir, input.privateKeyHex);
  return { addonDir, archive: await addonArchive(addonDir) };
}

/**
 * @param {string} repoRoot
 * @param {Buffer} archive
 * @param {string} publicKeyDerHex
 */
export function stageLabOutputs(repoRoot, archive, publicKeyDerHex) {
  const dir = path.join(repoRoot, LAB_STAGE_REL);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, LAB_ADDON_NAME), archive);
  fs.writeFileSync(path.join(dir, LAB_PUBLIC_KEY_NAME), `${publicKeyDerHex}\n`, { mode: 0o644 });
}

/**
 * @param {{ repoRoot: string, env?: NodeJS.ProcessEnv, fixtureDir?: string }} input
 */
export async function signLabFixtureRelease(input) {
  const env = input.env ?? process.env;
  const blocked = blockedLabFixture(env);
  if (blocked) return blocked;
  const privateKeyHex = String(env[LAB_FIXTURE_SECRET]).trim();
  assertDistinctFromPublisherSecret(privateKeyHex, env.KIT_PUBLISHER_PRIVATE_KEY);
  const derived = ed25519FromPkcs8Hex(privateKeyHex);
  const trust = JSON.parse(fs.readFileSync(path.join(input.repoRoot, PRODUCTION_TRUST), 'utf8'));
  const productionPublicHex = fs.readFileSync(
    path.join(input.repoRoot, PRODUCTION_PUBLIC_KEY),
    'utf8'
  );
  assertNotProductionKey({
    publicKeyDerHex: derived.publicKeyDerHex,
    fingerprint: derived.fingerprint,
    trust,
    productionPublicHex,
  });
  const committedPath = path.join(input.repoRoot, COMMITTED_LAB_PUBLIC_KEY);
  const committedText = fs.existsSync(committedPath) ? fs.readFileSync(committedPath, 'utf8') : null;
  const publicKeyDerHex = resolveCommittedPublicKey(derived.publicKeyDerHex, committedText);
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-fixture-'));
  try {
    const { archive } = await createSignedLabAddon({
      fixtureDir: input.fixtureDir ?? path.join(input.repoRoot, FIXTURE_REL),
      privateKeyHex,
      workDir,
    });
    stageLabOutputs(input.repoRoot, archive, publicKeyDerHex);
    return { blocked: false, fingerprint: derived.fingerprint, publicKeyDerHex };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
