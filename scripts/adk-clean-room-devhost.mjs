/**
 * Dev host image for the clean-room journey and the nightly conformance job.
 *
 * The image is the same default as `kassis-addon dev`. Nothing is on GHCR until
 * that image exists and the package is public (P22/P29). Both callers print
 * `blocked` and continue when the manifest is missing. They do not pull.
 *
 *   node scripts/adk-clean-room-devhost.mjs --conformance
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_DEVHOST_IMAGE } from '../packages/addon-cli/src/kit/engine/devHostImage.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Same default as `kassis-addon dev`. Override with KASSIS_DEVHOST_IMAGE. */
export const PINNED_DEVHOST_IMAGE = DEFAULT_DEVHOST_IMAGE;

const MANIFEST_ACCEPT = [
  'application/vnd.oci.image.index.v1+json',
  'application/vnd.docker.distribution.manifest.list.v2+json',
  'application/vnd.docker.distribution.manifest.v2+json',
].join(', ');

export function devhostImage() {
  const fromEnv = process.env.KASSIS_DEVHOST_IMAGE;
  if (fromEnv !== undefined && fromEnv.trim()) return fromEnv.trim();
  return PINNED_DEVHOST_IMAGE;
}

/**
 * @param {string} image
 * @returns {string}
 */
export function blockedDevhostNotice(image) {
  return `blocked: ${image} is not published. Skipping the dev host until that image exists (P22/P29).\n`;
}

/**
 * @returns {Promise<{ image: string, published: boolean }>}
 */
export async function whenDevhostPublished() {
  const image = devhostImage();
  const status = await manifestStatus(image);
  return { image, published: status === 200 };
}

/**
 * @param {string} addonId
 */
export function stopDevhostContainers(addonId) {
  const slug = addonId
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const id = slug.length > 0 ? slug : 'addon';
  spawnSync('docker', ['rm', '-f', `kassis-devhost-${addonId}`, `kassis-tier2-runner-${id}`], {
    encoding: 'utf8',
    windowsHide: true,
  });
  spawnSync('docker', ['network', 'rm', `kassis-tier2-${id}`], {
    encoding: 'utf8',
    windowsHide: true,
  });
}

/**
 * @param {string} image
 * @returns {Promise<number>}
 */
async function manifestStatus(image) {
  const slash = image.indexOf('/');
  const colon = image.lastIndexOf(':');
  if (slash < 1 || colon <= slash) throw new Error(`devhost image needs a ghcr.io tag: ${image}`);
  const host = image.slice(0, slash);
  const repo = image.slice(slash + 1, colon);
  const tag = image.slice(colon + 1);
  if (host !== 'ghcr.io' || !repo || !tag) throw new Error(`devhost image needs a ghcr.io tag: ${image}`);
  const tokenResponse = await fetch(
    `https://${host}/token?service=${host}&scope=${encodeURIComponent(`repository:${repo}:pull`)}`
  );
  if (!tokenResponse.ok) return tokenResponse.status;
  const tokenBody = await tokenResponse.json();
  const token = tokenBody && typeof tokenBody.token === 'string' ? tokenBody.token : '';
  const manifest = await fetch(`https://${host}/v2/${repo}/manifests/${encodeURIComponent(tag)}`, {
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      accept: MANIFEST_ACCEPT,
    },
  });
  return manifest.status;
}

/**
 * @param {string} image
 */
async function runConformance(image) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-devhost-'));
  const addonId = 'clean-room';
  fs.writeFileSync(
    path.join(work, 'manifest.json'),
    `${JSON.stringify({ id: addonId, publisher: 'acme', tier: 2 }, null, 2)}\n`
  );
  const cli = path.join(repoRoot, 'packages/addon-cli/bin/kassis-addon.mjs');
  try {
    const started = spawnSync(
      process.execPath,
      ['--experimental-strip-types', cli, 'dev', `--image=${image}`, '--json'],
      { cwd: work, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 }
    );
    if (started.status !== 0) {
      throw new Error(`kassis-addon dev failed (${started.status ?? 'signal'})\n${started.stdout ?? ''}\n${started.stderr ?? ''}`.trim());
    }
    const line = (started.stdout ?? '').trim().split(/\r?\n/).find((entry) => entry.startsWith('{'));
    const parsed = line ? JSON.parse(line) : null;
    const url = parsed && parsed.data && typeof parsed.data.url === 'string' ? parsed.data.url : '';
    if (!parsed || parsed.ok !== true || !url) {
      throw new Error(`kassis-addon dev did not publish a URL\n${started.stdout ?? ''}`);
    }
    const token = process.env.KASSIS_LAB_TOKEN ?? '';
    if (!token) {
      throw new Error(
        `${image} is published. Set KASSIS_LAB_TOKEN to an admin bearer so nightly conformance can call the catalog.`
      );
    }
    const conformance = path.join(repoRoot, 'packages/addon-testkit/src/conformance/cli.mjs');
    const ran = spawnSync(process.execPath, [conformance, `--base-url=${url}`], {
      cwd: repoRoot,
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, KASSIS_LAB_URL: url, KASSIS_LAB_TOKEN: token },
    });
    process.stdout.write(ran.stdout ?? '');
    process.stderr.write(ran.stderr ?? '');
    if (ran.status !== 0) {
      throw new Error(`host conformance failed (${ran.status ?? 'signal'})`);
    }
  } finally {
    stopDevhostContainers(addonId);
    fs.rmSync(work, { recursive: true, force: true });
  }
}

async function main() {
  if (!process.argv.includes('--conformance')) {
    process.stderr.write('Usage: node scripts/adk-clean-room-devhost.mjs --conformance\n');
    process.exitCode = 1;
    return;
  }
  const found = await whenDevhostPublished();
  if (!found.published) {
    process.stdout.write(blockedDevhostNotice(found.image));
    return;
  }
  await runConformance(found.image);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : 'devhost conformance failed';
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}
