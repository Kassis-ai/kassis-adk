---
'@kassis/addon-api': minor
'@kassis/addon-sdk': minor
'@kassis/addon-testkit': minor
'@kassis/addon-cli': minor
---

Closed access defaults, additive in host API 1. An addon that installs today still installs.

- A `resourceTypes[]` entry that lists no `viewPermissions` is open to nobody. `kassis-addon check` warns with KADK-133. `manifestRecordViewPolicy` and `manifestAccessFindings` give a host the same reading, and `validateManifestV2` is unchanged. New host feature `records.viewPermissions`, refused with KADK-622.
- `registerDocumentable`, `registerLinkable` and `registerFlaggable` take an optional `canAccessOwner(caller, ownerId, action)`, where `action` is `view` or `edit`. Without a rule nobody may open what hangs on the record (KADK-229, a warning). `ownerAccessAllows` is the decision a host enforces. New host features `owners.access` and `owners.flagAccess`.
- `@kassis/addon-testkit`: `exerciseOutsiders` runs every handler and route of every declared record type as a person who may not open the record and as one who may. `kassis-host-conformance` probes the new features, including `records.outsider`, only on a host that lists them. The fake `guards.permission` and `guards.anyOf` throw when no permission is named, as the host does.
- `manifestSurface` and `diffManifestSurface` show record text that leaves the addon and changes it may draft, as `index:<type>=copy`, `ai:<type>` and `propose:<key>` in `dataAccess`. A manifest without those fields gives the same output as before.
