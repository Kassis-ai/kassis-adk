---
'@kassis/addon-api': minor
'@kassis/addon-sdk': minor
'@kassis/addon-testkit': minor
'@kassis/addon-cli': minor
---

Copies of record text an addon keeps, additive in host API 1. The field is optional, and a manifest without it validates as before.

- Manifest `database.recordCopies[]`: `{ store, holds, sources, access, erasure, retention }` for an owned table that keeps text taken from records. Each of the three rules is `{ today, enforcedBy, gap? }`, and a gap is `{ found, closedBy, missing }`.
- `validateManifestV2` refuses a copy in a table the addon does not own, a core table included (KADK-323), a second entry for the same table (KADK-116), and a rule that names no enforcing code and no gap (KADK-324).
- `manifestRecordCopies(manifest)` returns the copies a host adds to its register. `recordCopyGaps(copy)` names the rules that state a gap.
- `manifestSurface` and `diffManifestSurface` show `copy:<table>` for each copy and `copy-gap:<table>:<rule>` for each rule with a gap, in `dataAccess`. A manifest without the field gives the same bytes as before.
- Host feature id `records.copies`, with five conformance probes of kind `declareRecordCopy`.
- A copy the host keeps, such as the shared search index under `searchIndex: 'copy'`, is the host's store and is not declared here.

A host on a kit version before this one refuses a manifest that has the field as an unknown field (KADK-103).
