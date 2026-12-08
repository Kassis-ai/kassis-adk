/**
 * Text from a PDF. Compressed text streams are inflated. Page images are read when there is no text.
 */
import { createHash } from 'node:crypto';
import zlib from 'node:zlib';
import { ocrPageImages } from './pdfOcr.ts';

type Extracted = { text: string } | { error: string };

const cache = new Map<string, Extracted>();

function decodePdfLiteral(body: string): string {
  return body.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_all, token: string) => {
    if (token === 'n') return '\n';
    if (token === 'r') return '\r';
    if (token === 't') return '\t';
    if (token === 'b') return '\b';
    if (token === 'f') return '\f';
    if (token === '(' || token === ')' || token === '\\') return token;
    return String.fromCharCode(Number.parseInt(token, 8));
  });
}

function decodeHex(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length < 2 || clean.length % 2 !== 0 || !/^[0-9A-Fa-f]+$/.test(clean)) return '';
  const bytes = Buffer.from(clean, 'hex');
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let text = '';
    for (let index = 2; index + 1 < bytes.length; index += 2) {
      text += String.fromCharCode((bytes[index] ?? 0) << 8 | (bytes[index + 1] ?? 0));
    }
    return text;
  }
  return bytes.toString('latin1');
}

function pushLiterals(source: string, parts: string[]): void {
  const show = /\(((?:\\.|[^\\)])*)\)/g;
  let match = show.exec(source);
  while (match) {
    if (match[1]) parts.push(decodePdfLiteral(match[1]));
    match = show.exec(source);
  }
  const hex = /<([0-9A-Fa-f\s]+)>/g;
  let item = hex.exec(source);
  while (item) {
    const text = item[1] ? decodeHex(item[1]) : '';
    if (text) parts.push(text);
    item = hex.exec(source);
  }
}

function textFromPdfContent(content: string): string {
  const parts: string[] = [];
  const show = /\(((?:\\.|[^\\)])*)\)\s*Tj/g;
  let match = show.exec(content);
  while (match) {
    if (match[1]) parts.push(decodePdfLiteral(match[1]));
    match = show.exec(content);
  }
  const hexShow = /<([0-9A-Fa-f\s]+)>\s*Tj/g;
  let hex = hexShow.exec(content);
  while (hex) {
    const text = hex[1] ? decodeHex(hex[1]) : '';
    if (text) parts.push(text);
    hex = hexShow.exec(content);
  }
  const arrays = /\[([\s\S]*?)\]\s*TJ/g;
  let array = arrays.exec(content);
  while (array) {
    pushLiterals(array[1] ?? '', parts);
    array = arrays.exec(content);
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function inflate(data: Buffer): Buffer | null {
  const attempts = [data];
  const last = data[data.length - 1];
  if (data.length > 2 && (last === 0x0a || last === 0x0d)) attempts.push(data.subarray(0, -1));
  for (const attempt of attempts) {
    try {
      return zlib.inflateSync(attempt);
    } catch {
      try {
        return zlib.inflateRawSync(attempt);
      } catch {
        // The next slice may be the stream without a trailing newline.
      }
    }
  }
  return null;
}

function streamLength(raw: string, header: string): number | null {
  const matches = [...header.matchAll(/\/Length\s+(\d+)(?:\s+(\d+)\s+R)?/g)];
  const last = matches[matches.length - 1];
  if (!last?.[1]) return null;
  if (last[2] === '0') {
    const body = new RegExp(`(?:^|\\n)${last[1]} 0 obj\\s+(\\d+)\\s+endobj`).exec(raw);
    return body?.[1] ? Number(body[1]) : null;
  }
  return Number(last[1]);
}

function dataStart(raw: string, at: number): number | null {
  if (raw.startsWith('\r\n', at)) return at + 2;
  if (raw[at] === '\n' || raw[at] === '\r') return at + 1;
  return null;
}

function readStreams(bytes: Uint8Array): { filter: string; data: Buffer }[] {
  const raw = Buffer.from(bytes).toString('latin1');
  const streams: { filter: string; data: Buffer }[] = [];
  let cursor = 0;
  while (cursor < raw.length) {
    const at = raw.indexOf('stream', cursor);
    if (at < 0) break;
    const before = raw.slice(Math.max(0, at - 32), at);
    if (!/>>\s*$/.test(before)) {
      cursor = at + 6;
      continue;
    }
    const header = raw.slice(Math.max(0, raw.lastIndexOf('obj', at)), at);
    const length = streamLength(raw, header);
    const start = dataStart(raw, at + 6);
    if (length === null || start === null || start + length > bytes.length) {
      cursor = at + 6;
      continue;
    }
    const filter = /\/Filter\s*(?:\[\s*)?\/([A-Za-z0-9]+)/.exec(header)?.[1] ?? '';
    streams.push({ filter, data: Buffer.from(bytes.subarray(start, start + length)) });
    cursor = start + length;
  }
  return streams;
}

function readUncached(bytes: Uint8Array): Extracted {
  const parts: string[] = [];
  const images: Buffer[] = [];
  let pictured = false;
  for (const stream of readStreams(bytes)) {
    if (stream.filter === 'DCTDecode' || stream.filter === 'JPXDecode' || stream.filter === 'CCITTFaxDecode') {
      pictured = true;
      if (stream.filter === 'DCTDecode' && stream.data.length <= 12_000_000) images.push(stream.data);
      continue;
    }
    const data = stream.filter === 'FlateDecode' ? inflate(stream.data) : stream.data;
    if (!data || data.includes(0)) continue;
    const text = textFromPdfContent(data.toString('latin1'));
    if (text) parts.push(text);
  }
  const text = parts.join('\n').trim();
  if (text) return { text };
  const ocr = ocrPageImages(images);
  if (ocr) return { text: ocr };
  return { error: pictured ? 'picture' : 'no text' };
}

export function readPdf(bytes: Uint8Array): Extracted {
  const key = createHash('sha1').update(bytes).digest('hex');
  const hit = cache.get(key);
  if (hit) return hit;
  let result: Extracted;
  try {
    result = readUncached(bytes);
  } catch {
    result = { error: 'no text' };
  }
  if (cache.size > 20) cache.clear();
  cache.set(key, result);
  return result;
}
