import { describe, expect, it } from 'vitest';
import { certifyAttestation } from '../../../../tools/adk/certifyAttestation.mjs';

const lock = {
  version: '3',
  hash: 'abc',
  guardrails: [
    { key: 'no-core-edits', severity: 'blocking', verification: 'human' },
    {
      key: 'manifest-valid',
      severity: 'blocking',
      verification: 'machine',
      checkId: 'kassis addon check',
    },
    { key: 'readme', severity: 'advisory', verification: 'human' },
  ],
};

describe('certifyAttestation', () => {
  it('fails with KADK-701 and KADK-709 when the files are missing', () => {
    const result = certifyAttestation({ lock: null, attestation: null });
    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toEqual(['KADK-709', 'KADK-701']);
  });

  it('fails with KADK-704 when the attestation is for a different profile version', () => {
    const result = certifyAttestation({
      lock,
      attestation: { version: '2', lockHash: 'abc', answers: [] },
    });
    expect(result.issues.some((issue) => issue.code === 'KADK-704')).toBe(true);
    expect(result.ok).toBe(false);
  });

  it('fails with KADK-703 when a blocking guardrail is violated', () => {
    const result = certifyAttestation({
      lock,
      attestation: {
        version: '3',
        lockHash: 'abc',
        answers: [
          { key: 'no-core-edits', outcome: 'violated', note: 'edited server/' },
          {
            key: 'manifest-valid',
            outcome: 'followed',
            note: null,
            evidence: null,
          },
          { key: 'readme', outcome: 'followed', note: null, evidence: null },
        ],
      },
      checks: { checks: [{ id: 'kassis addon check', exitCode: 0 }] },
    });
    expect(result.issues.map((issue) => issue.code)).toContain('KADK-703');
    expect(result.ok).toBe(false);
  });

  it('passes when every blocking guardrail is followed and the lock hash matches', () => {
    const result = certifyAttestation({
      lock,
      attestation: {
        version: '3',
        lockHash: 'abc',
        answers: [
          { key: 'no-core-edits', outcome: 'followed', note: null, evidence: null },
          {
            key: 'manifest-valid',
            outcome: 'followed',
            note: null,
            evidence: null,
          },
        ],
      },
      checks: { checks: [{ id: 'kassis addon check', exitCode: 0 }] },
    });
    expect(result.issues.map((issue) => issue.code)).toEqual(['KADK-713']);
    expect(result.ok).toBe(true);
  });

  it('fails with KADK-714 when an outcome is blank or null', () => {
    const result = certifyAttestation({
      lock,
      attestation: {
        version: '3',
        lockHash: 'abc',
        answers: [
          { key: 'no-core-edits', outcome: '', note: null, evidence: null },
          { key: 'manifest-valid', outcome: null, note: null, evidence: null },
          { key: 'readme', outcome: 'followed', note: null, evidence: null },
        ],
      },
      checks: null,
    });
    const blocked = result.issues.filter((issue) => issue.code === 'KADK-714');
    expect(blocked).toHaveLength(2);
    expect(blocked[0]?.message).toContain('(blank)');
    expect(blocked[1]?.message).toContain('null');
    expect(result.ok).toBe(false);
  });

  it('fails with KADK-707 and warns KADK-715 when machine evidence is typed by hand', () => {
    const result = certifyAttestation({
      lock,
      attestation: {
        version: '3',
        lockHash: 'abc',
        answers: [
          { key: 'no-core-edits', outcome: 'followed', note: null, evidence: null },
          {
            key: 'manifest-valid',
            outcome: 'followed',
            note: null,
            evidence: { checkId: 'kassis-addon-certify' },
          },
          { key: 'readme', outcome: 'followed', note: null, evidence: null },
        ],
      },
      checks: { checks: [{ id: 'kassis-addon-check', exitCode: 0 }] },
    });
    expect(result.issues.map((issue) => issue.code)).toEqual(['KADK-715', 'KADK-707']);
    expect(result.ok).toBe(false);
  });

  it('uses catalogue fixHint for profile guardrail violations when KADK matches', () => {
    const profileLock = {
      version: '2',
      hash: 'def',
      guardrails: [
        {
          key: 'adk.work-in-own-repo',
          severity: 'blocking',
          verification: 'self',
        },
      ],
    };
    const result = certifyAttestation({
      lock: profileLock,
      attestation: {
        version: '2',
        lockHash: 'def',
        answers: [
          {
            key: 'adk.work-in-own-repo',
            outcome: 'violated',
            note: 'touched server/',
          },
        ],
      },
      checks: null,
    });
    const violated = result.issues.find((issue) => issue.code === 'KADK-703');
    expect(violated?.fix).toContain('addon repository');
    expect(result.ok).toBe(false);
  });

  it('warns KADK-715 and still passes when the checks file recorded the machine check', () => {
    const result = certifyAttestation({
      lock,
      attestation: {
        version: '3',
        lockHash: 'abc',
        answers: [
          { key: 'no-core-edits', outcome: 'followed', note: null, evidence: null },
          {
            key: 'manifest-valid',
            outcome: 'followed',
            note: null,
            evidence: { checkId: 'kassis addon check' },
          },
          { key: 'readme', outcome: 'followed', note: null, evidence: null },
        ],
      },
      checks: { checks: [{ id: 'kassis addon check', exitCode: 0 }] },
    });
    expect(result.issues.map((issue) => issue.code)).toEqual(['KADK-715']);
    expect(result.ok).toBe(true);
  });

  it('fails with KADK-707 when one of several named machine checks did not pass', () => {
    const checkIds = ['kassis-addon-check', 'kassis-addon-build', 'kassis-addon-test'];
    const result = certifyAttestation({
      lock: {
        version: '2',
        hash: 'ghi',
        guardrails: [
          { key: 'adk.certify', severity: 'blocking', verification: 'machine', checkIds },
        ],
      },
      attestation: {
        version: '2',
        lockHash: 'ghi',
        answers: [{ key: 'adk.certify', outcome: 'followed', note: null, evidence: null }],
      },
      checks: {
        checks: checkIds.map((id) => ({ id, exitCode: id === 'kassis-addon-build' ? 1 : 0 })),
      },
    });
    expect(result.issues.map((issue) => issue.code)).toEqual(['KADK-707']);
    expect(result.ok).toBe(false);
  });
});
