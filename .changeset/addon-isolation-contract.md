---
'@kassis/addon-sdk': minor
'@kassis/addon-api': minor
'@kassis/addon-testkit': minor
---

Addon isolation contract for tier 1 addons, additive in host API 1.

- Manifest v2: `database.readAccess` is read only. The host refuses a write (KADK-319) or DDL (KADK-320) on those tables. A new optional `database.writeAccess[]` (`{ table, justification, removalDeadline? }`) declares a justified row-write grant on a core table; DDL stays refused. A new optional `hostServices` lists the host container keys an addon resolves; the host refuses any other key (KADK-224). Both are tier 1 only (KADK-321, KADK-225), and a table may sit at one access level only (KADK-322).
- `@kassis/addon-sdk` exports `manifestTableAccess`, `manifestHostServices` and `AddonIsolationMode` so the host enforces the same meaning the validator checks.
- `@kassis/addon-api`: the manifest surface diff shows `write:<table>` grants under `dataAccess` and a new `hostServices` list.
- `@kassis/addon-testkit`: `kassis-host-conformance` adds the `isolation.*` cases. They call `POST /api/v1/adk/conformance/isolation` and fail a host that lets an addon write a readAccess table, run DDL on a table it does not own, or resolve an undeclared host service, and a host that is not in `enforce` mode. A host without that endpoint fails these cases.
