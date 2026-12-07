/**
 * Sign coding profiles during the kit release.
 *
 *   KIT_PUBLISHER_PRIVATE_KEY=<pkcs8-der-hex> node tools/release/signCodingProfiles.mjs
 *
 * The key is the kit publisher key from P28, not the cosign key. It is read
 * from the environment and is not written to disk. Verification uses
 * packages/addon-api/keys/addon_verification_public.key.
 *
 * Kassis tools/signing/sign-coding-profile.mjs must stop writing into a
 * sibling kit checkout. The server reads profiles from the installed package.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { signReleaseProfiles } from '../../packages/addon-api/src/profiles/signCodingProfile.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const privateKeyHex = process.env.KIT_PUBLISHER_PRIVATE_KEY;
  if (!privateKeyHex || !privateKeyHex.trim()) {
    fail(
      'Needs Joe: P28. Set KIT_PUBLISHER_PRIVATE_KEY to the kit publisher PKCS8 DER hex. No profile was signed.'
    );
  }
  const publicKeyPath = path.join(
    repoRoot,
    'packages',
    'addon-api',
    'keys',
    'addon_verification_public.key'
  );
  try {
    signReleaseProfiles({
      profilesDir: path.join(repoRoot, 'packages', 'addon-api', 'profiles'),
      privateKeyHex,
      publicKeyHex: fs.readFileSync(publicKeyPath, 'utf8'),
    });
  } catch (error) {
    fail(error instanceof Error ? error.message : 'profile signing failed');
  }
  process.stdout.write('Signed addon-coding-agent v3 and promoted it to the default profile.\n');
}
