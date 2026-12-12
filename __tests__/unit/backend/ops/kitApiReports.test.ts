import { describe, expect, it } from 'vitest';
import {
  classifyApiDiff,
  reviewReportChange,
  signatureMap,
} from '../../../../tools/ci/apiReportDiff.mjs';

const report = (body: string) => `## API Report File\n\n\`\`\`ts\n${body}\n\`\`\`\n`;

const base = report(
  [
    'export function keep(value: string): string;',
    '',
    'export interface Box {',
    '    readonly id: string;',
    '}',
  ].join('\n')
);

describe('kit API report diff', () => {
  it('reads an export and the body of an interface', () => {
    const signatures = signatureMap(base);
    expect(signatures.get('keep')).toBe('export function keep(value: string): string;');
    expect(signatures.get('Box')).toContain('readonly id: string;');
  });

  it('ignores CRLF line endings from a Windows checkout', () => {
    const crlf = base.replace(/\n/g, '\r\n');
    expect(classifyApiDiff(base, crlf)).toMatchObject({ changed: false, breaking: false });
  });

  it('treats a new export as a non-breaking change', () => {
    const next = report(
      `${signatureMap(base).get('keep')}\n\nexport const added = "x";\n\nexport interface Box {\n    readonly id: string;\n}`
    );
    const diff = classifyApiDiff(base, next);
    expect(diff.changed).toBe(true);
    expect(diff.breaking).toBe(false);
    expect(reviewReportChange({
      before: base,
      after: next,
      version: '0.2.0',
      bump: 1,
      pullRequest: false,
      hasLabel: false,
    })).toEqual([]);
  });

  it('fails a removed export without a changeset, and accepts a minor bump on 0.x', () => {
    const next = report('export function keep(value: string): string;');
    expect(classifyApiDiff(base, next).breakingNames).toEqual(['Box']);
    expect(reviewReportChange({
      before: base,
      after: next,
      version: '0.2.0',
      bump: 0,
      pullRequest: true,
      hasLabel: false,
    })).toEqual(['changeset', 'bump', 'label']);
    expect(reviewReportChange({
      before: base,
      after: next,
      version: '0.2.0',
      bump: 2,
      pullRequest: true,
      hasLabel: true,
    })).toEqual([]);
  });

  it('requires a major bump once the package is 1.x', () => {
    const next = report('export function keep(value: number): string;');
    expect(reviewReportChange({
      before: base,
      after: next,
      version: '1.2.0',
      bump: 2,
      pullRequest: false,
      hasLabel: false,
    })).toEqual(['bump']);
  });
});
