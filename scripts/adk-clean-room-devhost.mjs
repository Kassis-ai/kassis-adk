/**
 * Dev host image for the clean-room journey and the nightly conformance job.
 *
 * Probe GHCR without credentials. Required live checks fail on a missing or
 * private image. Local package-only checks may skip an unavailable image.
 */
import { spawnSync } from 'node:child_process';
import { DEFAULT_DEVHOST_IMAGE } from '../packages/addon-cli/src/kit/engine/devHostImage.mjs';

/** Same default as `kassis-addon dev`. Override with KASSIS_DEVHOST_IMAGE. */
export const PINNED_DEVHOST_IMAGE = DEFAULT_DEVHOST_IMAGE;

const MANIFEST_ACCEPT = [
  'application/vnd.oci.image.index.v1+json',
  'application/vnd.oci.image.manifest.v1+json',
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
  return `blocked: ${image} is unavailable to anonymous clients. Skipping the dev host.\n`;
}

/**
 * @returns {Promise<{ image: string, published: boolean }>}
 */
export async function whenDevhostPublished(required = process.env.KASSIS_REQUIRE_DEVHOST === 'true') {
  const image = devhostImage();
  const status = await manifestStatus(image);
  if (status !== 200 && (required || ![401, 403, 404].includes(status))) {
    throw new Error(`Anonymous devhost check failed for ${image} (GHCR HTTP ${status})`);
  }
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
