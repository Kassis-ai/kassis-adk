import { describe, expect, it } from 'vitest';
import {
  diffManifestSurface,
  manifestSurface,
  summarizeDeploymentEvidence,
  type ManifestSnapshot,
} from '@kassis/adk-protocol';

const previous: ManifestSnapshot = {
  tier: 1,
  permissions: [{ name: 'sample.view' }],
  egress: { hosts: ['old.example'] },
  events: { publishes: [{ name: 'sample.case.opened' }], subscribes: ['core.case.closed'] },
  database: { ownedTables: ['sample_items'], readAccess: ['cases'] },
};

const next: ManifestSnapshot = {
  tier: 2,
  permissions: [{ name: 'sample.view' }, { name: 'sample.edit' }],
  egress: { hosts: ['new.example'] },
  events: { publishes: [{ name: 'sample.case.opened' }] },
  provides: [{ capability: 'sample.check', version: '1.0.0' }],
  database: { ownedTables: ['sample_items'] },
};

describe('deployment evidence summary', () => {
  it('diffs permissions, egress, events, capabilities, data access and tier', () => {
    const diff = diffManifestSurface(previous, next);
    expect(diff.tier).toEqual({ from: 1, to: 2 });
    expect(diff.permissions).toEqual({ added: ['sample.edit'], removed: [] });
    expect(diff.egressHosts).toEqual({ added: ['new.example'], removed: ['old.example'] });
    expect(diff.events.removed).toEqual(['subscribe:core.case.closed']);
    expect(diff.capabilities.added).toEqual(['provide:sample.check@1.0.0']);
    expect(diff.dataAccess).toEqual({ added: [], removed: ['read:cases'] });
  });

  it('shows the host content hash and manifest diff beside the client evidence', () => {
    const clientDiff = diffManifestSurface(null, previous);
    const summary = summarizeDeploymentEvidence({
      clientContentHash: 'sha256-client',
      hostContentHash: 'sha256-host',
      clientManifestDiff: clientDiff,
      previousManifest: previous,
      nextManifest: next,
      answers: [
        { key: 'adk.lowest-rung', outcome: 'followed', verification: 'self' },
        { key: 'adk.certify', outcome: 'followed', verification: 'machine' },
      ],
    });
    expect(summary.contentHash).toEqual({
      client: 'sha256-client',
      host: 'sha256-host',
      match: false,
    });
    expect(summary.manifestDiff.client).toEqual(clientDiff);
    expect(summary.manifestDiff.host.permissions.added).toEqual(['sample.edit']);
    expect(summary.answers).toEqual([
      { key: 'adk.lowest-rung', outcome: 'followed', label: 'self-attested' },
      { key: 'adk.certify', outcome: 'followed', label: 'machine' },
    ]);
  });

  it('shows new write grants and host services as widened access', () => {
    const widened: ManifestSnapshot = {
      ...previous,
      database: {
        ownedTables: ['sample_items'],
        readAccess: ['cases'],
        writeAccess: [{ table: 'entities' }],
      },
      hostServices: ['caseService'],
    };
    const diff = diffManifestSurface(previous, widened);
    expect(diff.dataAccess).toEqual({ added: ['write:entities'], removed: [] });
    expect(diff.hostServices).toEqual({ added: ['caseService'], removed: [] });
  });

  it('shows text that leaves the addon and proposable changes as widened access', () => {
    const type = { type: 'sample:note', label: 'Note', searchIndex: 'copy', aiText: true };
    const open: ManifestSnapshot = {
      ...previous,
      resourceTypes: [type, { type: 'sample:row', searchIndex: 'inPlace', aiText: false }],
      changes: { operations: ['sample.note.edit'] },
    };
    const entries = ['ai:sample:note', 'index:sample:note=copy', 'propose:sample.note.edit'];
    expect(diffManifestSurface(previous, open).dataAccess).toEqual({ added: entries, removed: [] });
    expect(diffManifestSurface(open, previous).dataAccess).toEqual({ added: [], removed: entries });
    expect(diffManifestSurface(open, open).dataAccess).toEqual({ added: [], removed: [] });
  });

  it('shows a copy of record text the addon starts to keep, and each rule with a gap', () => {
    const rule = { today: 'Readers of the item only.', enforcedBy: ['src/routes/items.ts'] };
    const open = { today: 'Nothing.', enforcedBy: [], gap: { found: '2026-12-22', closedBy: '1.1', missing: 'x' } };
    const copy = { store: 'sample_items', holds: 'Item text.', sources: ['sample:item'], access: rule, erasure: rule };
    const withCopy = (retention: unknown): ManifestSnapshot => ({
      ...previous,
      database: { ...previous.database, recordCopies: [{ ...copy, retention }] },
    });
    expect(diffManifestSurface(previous, withCopy(open)).dataAccess).toEqual({
      added: ['copy-gap:sample_items:retention', 'copy:sample_items'],
      removed: [],
    });
    expect(diffManifestSurface(withCopy(open), withCopy(rule)).dataAccess).toEqual({
      added: [],
      removed: ['copy-gap:sample_items:retention'],
    });
    expect(diffManifestSurface(withCopy(rule), previous).dataAccess).toEqual({ added: [], removed: ['copy:sample_items'] });
  });

  it('gives the same bytes as before for a manifest without those fields', () => {
    const plain = { ...previous, resourceTypes: [{ type: 'sample:note' }], changes: {} };
    expect(JSON.stringify(manifestSurface(plain))).toBe(
      '{"tier":1,"permissions":["sample.view"],"egressHosts":["old.example"],' +
        '"events":["publish:sample.case.opened","subscribe:core.case.closed"],"capabilities":[],' +
        '"dataAccess":["owned:sample_items","read:cases"],"hostServices":[]}'
    );
  });

  it('matches when the host recomputes the same content hash', () => {
    const summary = summarizeDeploymentEvidence({
      clientContentHash: 'sha256-same',
      hostContentHash: 'sha256-same',
      clientManifestDiff: null,
      previousManifest: null,
      nextManifest: null,
      answers: [{ key: 'adk.work-in-own-repo', outcome: null, verification: 'human' }],
    });
    expect(summary.contentHash.match).toBe(true);
    expect(summary.manifestDiff.client).toBeNull();
    expect(summary.manifestDiff.host.tier).toEqual({ from: null, to: null });
    expect(summary.answers[0]).toEqual({
      key: 'adk.work-in-own-repo',
      outcome: null,
      label: 'self-attested',
    });
  });
});
