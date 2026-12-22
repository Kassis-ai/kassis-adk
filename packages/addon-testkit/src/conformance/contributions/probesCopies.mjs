/**
 * Probes for host feature `records.copies`: a host reads `database.recordCopies` when it loads
 * an addon. Each probe carries the `database` block of a manifest whose one copy the host
 * takes into its register or refuses. A host decides with the code that reads a real manifest.
 */
import { COPY } from './probeManifest.mjs';

const OWNED = 'acp_note_snapshots';
const CORE = 'cases';
const RULE = Object.freeze({ today: 'Readers of the note only.', enforcedBy: ['src/routes/notes.ts'] });
const GAP = Object.freeze({
  today: 'Nothing.',
  enforcedBy: [],
  gap: { found: '2026-12-22', closedBy: 'the next version', missing: 'No retention period.' },
});
const BARE = Object.freeze({ today: 'Nothing.', enforcedBy: [] });

/** @param {string} id @param {Record<string, unknown>} entry @param {string | null} expect */
function declared(id, entry, expect) {
  const copy = { store: OWNED, holds: 'The text of a note when it was closed.', sources: [COPY], access: RULE, erasure: RULE, retention: RULE, ...entry };
  return {
    id: `copies.declare.${id}`,
    feature: 'records.copies',
    kind: 'declareRecordCopy',
    database: { ownedTables: [OWNED], readAccess: [CORE], recordCopies: [copy] },
    expect,
  };
}

export const COPY_PROBES = Object.freeze([
  declared('complete', {}, null),
  declared('with-gap', { retention: GAP }, null),
  declared('core-table', { store: CORE }, 'KADK-323'),
  declared('table-not-owned', { store: 'acp_other_table' }, 'KADK-323'),
  declared('no-code-and-no-gap', { erasure: BARE }, 'KADK-324'),
]);
