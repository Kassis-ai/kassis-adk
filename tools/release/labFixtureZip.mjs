/**
 * Store-zip for the lab reference addon. Same layout as kassis-addon package:
 * signed manifest, content-hash files, sbom, certify evidence when present,
 * and frontend/dist when present. This module does not invent evidence.
 */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { listAddonContentFiles, listUiContentFiles } from '../../packages/addon-api/src/protocol/addonContentHash.mjs';

const ZIP_TIME = 0;
const ZIP_DATE = ((2026 - 1980) << 9) | (10 << 5) | 28;

/**
 * @param {string} name
 * @returns {string}
 */
function zipPath(name) {
  const normalized = name.replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = normalized.split('/');
  if (!normalized || parts.some((part) => part === '' || part === '..' || part === '.')) {
    throw new Error(`Refusing zip entry ${name}`);
  }
  return normalized;
}

/**
 * @param {string} directory
 * @param {string} prefix
 * @param {{ name: string, data: Buffer }[]} entries
 */
async function walkFiles(directory, prefix, entries) {
  const children = await fsp.readdir(directory, { withFileTypes: true });
  for (const child of children) {
    const absolute = path.join(directory, child.name);
    const name = `${prefix}/${child.name}`;
    const linked = await fsp.lstat(absolute);
    if (linked.isSymbolicLink()) throw new Error(`${name} is a symbolic link`);
    if (linked.isDirectory()) {
      await walkFiles(absolute, name, entries);
      continue;
    }
    if (!linked.isFile()) throw new Error(`${name} is not a regular file`);
    entries.push({ name: zipPath(name), data: await fsp.readFile(absolute) });
  }
}

/**
 * @param {string} dir
 * @returns {Promise<{ name: string, data: Buffer }[]>}
 */
async function evidenceEntries(dir) {
  /** @type {{ name: string, data: Buffer }[]} */
  const entries = [];
  const certified = path.join(dir, '.kassis', 'evidence');
  if (fs.existsSync(certified)) await walkFiles(certified, 'evidence', entries);
  for (const name of ['attestation.json', 'agent-profile.lock.json']) {
    const file = path.join(dir, '.kassis', name);
    const zipName = `evidence/${name}`;
    if (!fs.existsSync(file) || entries.some((entry) => entry.name === zipName)) continue;
    entries.push({ name: zipPath(zipName), data: await fsp.readFile(file) });
  }
  const evidenceDir = path.join(dir, 'evidence');
  if (!fs.existsSync(evidenceDir)) return entries;
  const stat = await fsp.lstat(evidenceDir);
  if (!stat.isDirectory()) throw new Error('evidence must be a directory');
  await walkFiles(evidenceDir, 'evidence', entries);
  return entries;
}

/**
 * @param {string} dir
 * @returns {Promise<{ name: string, data: Buffer }[]>}
 */
async function uiBundleEntries(dir) {
  const files = await listUiContentFiles(dir);
  return files.map((file) => ({
    name: zipPath(file.relativePath),
    data: fs.readFileSync(file.absolutePath),
  }));
}

/**
 * @param {{ name: string, data: Buffer }} left
 * @param {{ name: string, data: Buffer }} right
 */
function byName(left, right) {
  if (left.name < right.name) return -1;
  if (left.name > right.name) return 1;
  return 0;
}

/**
 * @param {readonly { name: string, data: Buffer }[]} entries
 * @returns {Buffer}
 */
export function storeZip(entries) {
  /** @type {Buffer[]} */
  const locals = [];
  /** @type {Buffer[]} */
  const centrals = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const checksum = crc32(entry.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(ZIP_TIME, 10);
    local.writeUInt16LE(ZIP_DATE, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(entry.data.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, entry.data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(ZIP_TIME, 12);
    central.writeUInt16LE(ZIP_DATE, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(entry.data.length, 20);
    central.writeUInt32LE(entry.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += 30 + name.length + entry.data.length;
  }
  const centralDirectory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, centralDirectory, end]);
}

/**
 * @param {Buffer} data
 * @returns {number}
 */
function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 1) !== 0 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * @param {string} dir
 * @returns {Promise<Buffer>}
 */
export async function addonArchive(dir) {
  const files = await listAddonContentFiles(dir);
  /** @type {{ name: string, data: Buffer }[]} */
  const entries = [
    { name: 'manifest.json', data: await fsp.readFile(path.join(dir, 'manifest.json')) },
  ];
  for (const file of files) {
    entries.push({
      name: zipPath(file.relativePath),
      data: await fsp.readFile(file.absolutePath),
    });
  }
  if (!entries.some((entry) => entry.name === 'sbom.json')) {
    const sbom = path.join(dir, 'sbom.json');
    if (fs.existsSync(sbom)) entries.push({ name: 'sbom.json', data: await fsp.readFile(sbom) });
  }
  entries.push(...(await evidenceEntries(dir)));
  entries.push(...(await uiBundleEntries(dir)));
  entries.sort(byName);
  return storeZip(entries);
}

/**
 * @param {Buffer} archive
 * @param {string} name
 * @returns {Buffer | null}
 */
export function readStoredEntry(archive, name) {
  let offset = 0;
  while (offset + 30 <= archive.length) {
    if (archive.readUInt32LE(offset) !== 0x04034b50) return null;
    const nameLength = archive.readUInt16LE(offset + 26);
    const extraLength = archive.readUInt16LE(offset + 28);
    const size = archive.readUInt32LE(offset + 18);
    const entryName = archive.subarray(offset + 30, offset + 30 + nameLength).toString('utf8');
    const dataStart = offset + 30 + nameLength + extraLength;
    if (entryName === name) return archive.subarray(dataStart, dataStart + size);
    offset = dataStart + size;
  }
  return null;
}
