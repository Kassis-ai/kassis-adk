/**
 * Text from a BRD the order check can read. Bytes stay unchanged on disk.
 * Pdf and docx with no text are unreadable.
 */
import zlib from 'node:zlib';
import { readPdf } from './pdfText.ts';

type Extracted = { text: string } | { error: string };

function extension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

function zipEntries(bytes: Uint8Array): Map<string, Buffer> {
  const data = Buffer.from(bytes);
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    const method = data.readUInt16LE(offset + 8);
    const size = data.readUInt32LE(offset + 18);
    const nameLength = data.readUInt16LE(offset + 26);
    const extraLength = data.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const name = data.slice(nameStart, nameStart + nameLength).toString('utf8');
    const dataStart = nameStart + nameLength + extraLength;
    const payload = data.slice(dataStart, dataStart + size);
    let body = payload;
    if (method === 8) {
      try {
        body = zlib.inflateRawSync(payload);
      } catch {
        body = Buffer.alloc(0);
      }
    } else if (method !== 0) body = Buffer.alloc(0);
    entries.set(name, body);
    offset = dataStart + size;
  }
  return entries;
}

function decodeXml(text: string): string {
  return text
    .replace(/<w:p\b[^>]*>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_all, code: string) => String.fromCharCode(Number(code)))
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

function docxText(bytes: Uint8Array): Extracted {
  let entries: Map<string, Buffer>;
  try {
    entries = zipEntries(bytes);
  } catch {
    return { error: 'not a docx' };
  }
  const xml = entries.get('word/document.xml');
  if (!xml || xml.length === 0) return { error: 'no text' };
  const text = decodeXml(xml.toString('utf8'));
  return text ? { text } : { error: 'no text' };
}

function plainText(bytes: Uint8Array): Extracted {
  const data = Buffer.from(bytes);
  if (data.includes(0)) return { error: 'not text' };
  const text = data.toString('utf8').replace(/^\uFEFF/, '').trim();
  return text ? { text } : { error: 'no text' };
}

export function extractBrdText(name: string, bytes: Uint8Array): Extracted {
  const kind = extension(name);
  if (kind === '.md' || kind === '.txt') return plainText(bytes);
  if (kind === '.pdf') return readPdf(bytes);
  if (kind === '.docx') return docxText(bytes);
  return { error: 'unsupported type' };
}
