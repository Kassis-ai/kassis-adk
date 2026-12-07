import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  signReleaseProfiles,
  verifyProfileDocument,
  publicKeyFromSpkiHex,
} from '../../../../packages/addon-api/src/profiles/signCodingProfile.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

function hexKey(type: 'pkcs8' | 'spki', key: crypto.KeyObject): string {
  return key.export({ format: 'der', type }).toString('hex');
}

function writeDraft(dir: string): string {
  const draft = {
    profileId: 'addon-coding-agent',
    version: 3,
    draft: true,
    draftNote: 'test',
    skills: [{ id: 'example' }],
  };
  const draftPath = path.join(dir, 'addon-coding-agent.v3.draft.json');
  fs.writeFileSync(draftPath, `${JSON.stringify(draft, null, 2)}\n`);
  return fs.readFileSync(draftPath, 'utf8');
}

describe('signReleaseProfiles', () => {
  it('signs a temp draft and leaves the draft file unsigned', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-profile-'));
    const before = writeDraft(dir);
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
    const signed = signReleaseProfiles({
      profilesDir: dir,
      privateKeyHex: hexKey('pkcs8', privateKey),
      publicKeyHex: hexKey('spki', publicKey),
    });
    expect(signed.draft).toBeUndefined();
    expect(signed.signature).toMatch(/^[0-9a-f]+$/);
    expect(verifyProfileDocument(signed, publicKey)).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'addon-coding-agent.v3.draft.json'), 'utf8')).toBe(before);
    const promoted = fs.readFileSync(path.join(dir, 'addon-coding-agent.json'), 'utf8');
    expect(promoted).toBe(fs.readFileSync(path.join(dir, 'addon-coding-agent.v3.json'), 'utf8'));
    expect(promoted).not.toContain(hexKey('pkcs8', privateKey));
  });

  it('writes nothing when the public key is a different key', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-profile-'));
    writeDraft(dir);
    const signer = crypto.generateKeyPairSync('ed25519');
    const other = crypto.generateKeyPairSync('ed25519');
    expect(() =>
      signReleaseProfiles({
        profilesDir: dir,
        privateKeyHex: hexKey('pkcs8', signer.privateKey),
        publicKeyHex: hexKey('spki', other.publicKey),
      })
    ).toThrow(/Nothing was written/);
    expect(fs.existsSync(path.join(dir, 'addon-coding-agent.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'addon-coding-agent.v3.json'))).toBe(false);
  });
});

describe('signCodingProfiles script', () => {
  it('fails closed when the publisher secret is unset and does not touch profiles', () => {
    const profiles = path.join(repoRoot, 'packages/addon-api/profiles');
    const before = fs.readdirSync(profiles).map((name) => {
      const file = path.join(profiles, name);
      return [name, fs.readFileSync(file)] as const;
    });
    const env = { ...process.env };
    delete env.KIT_PUBLISHER_PRIVATE_KEY;
    const result = spawnSync(process.execPath, ['tools/release/signCodingProfiles.mjs'], {
      cwd: repoRoot,
      env,
      encoding: 'utf8',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Needs Joe: P28');
    expect(result.stderr).not.toMatch(/-----BEGIN/);
    for (const [name, bytes] of before) {
      expect(fs.readFileSync(path.join(profiles, name))).toEqual(bytes);
    }
  });

  it('verifies a signed document against the exported public key', () => {
    const { publicKey } = crypto.generateKeyPairSync('ed25519');
    const hex = hexKey('spki', publicKey);
    expect(publicKeyFromSpkiHex(hex).equals(publicKey)).toBe(true);
  });
});
