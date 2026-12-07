/**
 * Sign an addon coding profile with the kit publisher key.
 * The private key is PKCS8 DER hex and stays in memory. This module does not
 * read or write a key file.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildCanonicalManifestString } from '../protocol/canonicalJson.mjs';

const HEX = /^[0-9a-fA-F]+$/;

/**
 * @param {unknown} profile
 * @returns {Record<string, unknown>}
 */
export function profileForSignature(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error('profile is not an object');
  }
  const { draft: _draft, draftNote: _note, signature: _signature, ...body } = profile;
  return body;
}

/**
 * @param {string} hex
 * @param {'pkcs8' | 'spki'} type
 * @param {string} label
 */
function keyFromHex(hex, type, label) {
  const text = String(hex ?? '').trim();
  if (!HEX.test(text) || text.length < 64) {
    throw new Error(`${label} must be DER hex`);
  }
  const der = Buffer.from(text, 'hex');
  return type === 'pkcs8'
    ? crypto.createPrivateKey({ key: der, format: 'der', type: 'pkcs8' })
    : crypto.createPublicKey({ key: der, format: 'der', type: 'spki' });
}

/** @param {string} hex */
export function privateKeyFromPkcs8Hex(hex) {
  return keyFromHex(hex, 'pkcs8', 'KIT_PUBLISHER_PRIVATE_KEY');
}

/** @param {string} hex */
export function publicKeyFromSpkiHex(hex) {
  return keyFromHex(hex, 'spki', 'kit publisher public key');
}

/**
 * @param {unknown} profile
 * @param {crypto.KeyObject} privateKey
 */
export function signProfileDocument(profile, privateKey) {
  const body = profileForSignature(profile);
  const canonical = buildCanonicalManifestString(body);
  const signature = crypto.sign(null, Buffer.from(canonical, 'utf8'), privateKey).toString('hex');
  return { ...body, signature };
}

/**
 * @param {unknown} profile
 * @param {crypto.KeyObject} publicKey
 * @returns {boolean}
 */
export function verifyProfileDocument(profile, publicKey) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return false;
  const signature = profile.signature;
  if (typeof signature !== 'string' || !HEX.test(signature) || signature.length < 64) return false;
  const canonical = buildCanonicalManifestString(profile);
  return crypto.verify(null, Buffer.from(canonical, 'utf8'), publicKey, Buffer.from(signature, 'hex'));
}

/**
 * Sign the v3 draft, write addon-coding-agent.v3.json, and promote that
 * document to addon-coding-agent.json. The draft file is left unchanged.
 * Writes nothing when the signature does not match the kit public key.
 * @param {{ profilesDir: string, privateKeyHex: string, publicKeyHex: string }} input
 */
export function signReleaseProfiles(input) {
  const privateKey = privateKeyFromPkcs8Hex(input.privateKeyHex);
  const publicKey = publicKeyFromSpkiHex(input.publicKeyHex);
  const draftPath = path.join(input.profilesDir, 'addon-coding-agent.v3.draft.json');
  const draft = JSON.parse(fs.readFileSync(draftPath, 'utf8'));
  if (draft.profileId !== 'addon-coding-agent' || String(draft.version) !== '3') {
    throw new Error('The draft is not addon-coding-agent version 3.');
  }
  const signed = signProfileDocument(draft, privateKey);
  if (!verifyProfileDocument(signed, publicKey)) {
    throw new Error(
      'Needs Joe: P28. The kit publisher public key does not match KIT_PUBLISHER_PRIVATE_KEY. Nothing was written.'
    );
  }
  const text = `${JSON.stringify(signed, null, 2)}\n`;
  fs.writeFileSync(path.join(input.profilesDir, 'addon-coding-agent.v3.json'), text);
  fs.writeFileSync(path.join(input.profilesDir, 'addon-coding-agent.json'), text);
  return signed;
}
