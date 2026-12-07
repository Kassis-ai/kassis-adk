/**
 * Sign the lab reference addon during the kit release.
 *
 *   KIT_LAB_FIXTURE_PRIVATE_KEY=<pkcs8-der-hex> node tools/release/signLabFixture.mjs
 *
 * The key is a lab-only publisher key. It is not KIT_PUBLISHER_PRIVATE_KEY
 * and it is not the cosign key. When the secret is unset this process
 * prints a blocked notice and exits 0 so the rest of the release continues.
 * The private key is not written into the repository.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAB_ADDON_NAME, LAB_STAGE_REL, signLabFixtureRelease } from './labFixture.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await signLabFixtureRelease({ repoRoot, env: process.env });
    if (result.blocked) {
      process.stdout.write(`${result.notice}\n`);
    } else {
      process.stdout.write(
        `Signed ${LAB_ADDON_NAME} with lab key ${result.fingerprint} into ${LAB_STAGE_REL}.\n`
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'lab fixture signing failed';
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }
}
