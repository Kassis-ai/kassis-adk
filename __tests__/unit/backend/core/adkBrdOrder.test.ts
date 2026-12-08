import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  agentInstructionText,
  chooseRequirementRung,
  confirmBrdOrder,
  openBrdQuestions,
  shipFromUser,
  stageBrdFiles,
} from '@kassis/addon-cli';
import { writeAgentRuleFiles } from '../../../../tools/adk/agentRules.mjs';
import { buildProfileLock } from '../../../../tools/adk/profileLock.mjs';
import { readBundledProfile } from '../../../../tools/adk/profileBundle.mjs';

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'kassis-brd-'));
}

function pdf(text: string): Buffer {
  const stream = `BT (${text}) Tj ET`;
  return Buffer.from(
    `%PDF-1.4\n1 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n%%EOF\n`
  );
}

function docx(xml: string): Buffer {
  const data = Buffer.from(xml);
  const name = Buffer.from('word/document.xml');
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt32LE(zlib.crc32(data), 14);
  header.writeUInt32LE(data.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(name.length, 26);
  return Buffer.concat([header, name, data]);
}

describe('BRD order', () => {
  it('confirms two markdown files in supersede order', () => {
    const dir = tempDir();
    const base = Buffer.from('id: pricing\n\nOpen a case when the score is under 40.\n');
    const amend = Buffer.from('id: pricing-a2\n\nthis document supersedes pricing\nversion 2\n');
    const staged = stageBrdFiles(dir, [
      { name: 'a2.md', bytes: amend },
      { name: 'base.md', bytes: base },
    ]);
    expect(staged.ok, staged.reason).toBe(true);
    expect(staged.documents.map((doc) => doc.id)).toEqual(['pricing', 'pricing-a2']);
    const confirmed = confirmBrdOrder(dir);
    expect(confirmed.ok).toBe(true);
    const order = JSON.parse(fs.readFileSync(path.join(dir, 'brd', 'order.json'), 'utf8')) as {
      documents: { id: string }[];
    };
    expect(order.documents.map((doc) => doc.id)).toEqual(['pricing', 'pricing-a2']);
    expect(fs.readFileSync(path.join(dir, 'brd', 'base.md')).equals(base)).toBe(true);
  });

  it('stops when an amendment names a missing document', () => {
    const dir = tempDir();
    const report = stageBrdFiles(dir, [
      { name: 'amend.md', bytes: Buffer.from('id: amend\n\nthis document supersedes missing-brd\n') },
    ]);
    expect(report.ok).toBe(false);
    expect(report.reason).toContain('missing-brd');
    expect(fs.existsSync(path.join(dir, 'brd', 'order.json'))).toBe(false);
  });

  it('stops on an unreadable pdf and accepts one with text', () => {
    const dir = tempDir();
    const blank = stageBrdFiles(dir, [{ name: 'blank.pdf', bytes: Buffer.from('%PDF-1.4\n%%EOF\n') }]);
    expect(blank.ok).toBe(false);
    expect(blank.reason).toContain('blank.pdf');
    expect(blank.reason).toContain('unreadable');
    fs.rmSync(path.join(dir, 'brd', 'blank.pdf'));
    const readable = stageBrdFiles(dir, [
      { name: 'policy.pdf', bytes: pdf('id: policy version 2') },
    ]);
    expect(readable.ok, readable.reason).toBe(true);
    expect(readable.documents[0]?.file).toBe('policy.pdf');
  });

  it('lets a docx join the same check', () => {
    const dir = tempDir();
    const xml =
      '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>id: policy</w:t></w:r></w:p><w:p><w:r><w:t>Pricing version 3</w:t></w:r></w:p></w:document>';
    const report = stageBrdFiles(dir, [{ name: 'policy.docx', bytes: docx(xml) }]);
    expect(report.ok, report.reason).toBe(true);
    expect(confirmBrdOrder(dir).ok).toBe(true);
  });

  it('stops when two files share a version, dates run backwards, or there is no single base', () => {
    const shared = tempDir();
    const sharedReport = stageBrdFiles(shared, [
      { name: 'base-v1.md', bytes: Buffer.from('id: base\n') },
      { name: 'amend-v1.md', bytes: Buffer.from('id: amend\n\nthis document supersedes base\n') },
    ]);
    expect(sharedReport.reason).toContain('version 1');

    const backwards = tempDir();
    const backwardsReport = stageBrdFiles(backwards, [
      { name: 'base.md', bytes: Buffer.from('# Pricing 2024-05-01\nid: base\n') },
      { name: 'old.md', bytes: Buffer.from('# Pricing 2024-01-02\nid: old\n\nthis document supersedes base\n') },
    ]);
    expect(backwardsReport.reason).toContain('dates run backwards');
    expect(backwardsReport.reason).toContain('old.md');

    const roots = tempDir();
    const rootsReport = stageBrdFiles(roots, [
      { name: 'one.md', bytes: Buffer.from('id: one\n\nFirst.\n') },
      { name: 'two.md', bytes: Buffer.from('id: two\n\nSecond.\n') },
    ]);
    expect(rootsReport.reason).toBe('no single base');
    expect(rootsReport.documents.map((doc) => doc.file).sort()).toEqual(['one.md', 'two.md']);
  });

  it('reads text from a compressed pdf', () => {
    const dir = tempDir();
    const stream = zlib.deflateSync(Buffer.from('BT (id: policy version 4) Tj ET'));
    const header = `%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode /Length ${stream.length} >>\nstream\n`;
    const bytes = Buffer.concat([Buffer.from(header), stream, Buffer.from('\nendstream\nendobj\n%%EOF\n')]);
    const report = stageBrdFiles(dir, [{ name: 'policy.pdf', bytes }]);
    expect(report.ok, report.reason).toBe(true);
    expect(report.documents[0]?.id).toBe('policy');
  });
});

describe('requirement rungs and skills', () => {
  it('maps approval to facade and a vendor API to own-code', () => {
    expect(chooseRequirementRung('Ask for approval before close').rung).toBe('facade');
    const vendor = chooseRequirementRung('Call VendorScore and store the score');
    expect(vendor.rung).toBe('own-code');
    expect(vendor.host).toBe('VendorScore');
    expect(chooseRequirementRung('Studio already sends this prompt').rung).toBe('configuration');
  });

  it('asks a skill question when the BRD is silent and rules writes that same text', () => {
    const open = openBrdQuestions(
      [{ id: 'score', text: 'Open a case when the score is under 40.' }],
      []
    );
    expect(open.map((item) => item.question)).toContain(
      'Where does this data live today, and who owns it?'
    );
    expect(open[0]?.passage).toContain('Open a case');
    const lock = buildProfileLock(readBundledProfile('addon-coding-agent'));
    const text = agentInstructionText(lock);
    expect(text).toContain('adk.brd-questions');
    expect(text).toContain('adk.identify-feature');
    expect(text).toContain('Where does this data live today, and who owns it?');
    const dir = tempDir();
    writeAgentRuleFiles(lock, dir);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8')).toBe(text);
  });

  it('refuses a publisher key inside the addon folder', async () => {
    const dir = tempDir();
    const key = path.join(dir, 'publisher.key');
    fs.writeFileSync(key, 'not-a-key');
    const result = await shipFromUser(dir, key, 'http://127.0.0.1');
    expect(result.ok).toBe(false);
    expect(result.issues[0]?.message).toContain('outside the addon folder');
  });
});
