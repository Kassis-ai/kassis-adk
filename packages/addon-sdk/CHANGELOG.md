# @kassis/addon-sdk

## 0.5.0

### Minor Changes

- 346de9a: Addon isolation contract for tier 1 addons, additive in host API 1.
  
  - Manifest v2: `database.readAccess` is read only. The host refuses a write (KADK-319) or DDL (KADK-320) on those tables. A new optional `database.writeAccess[]` (`{ table, justification, removalDeadline? }`) declares a justified row-write grant on a core table; DDL stays refused. A new optional `hostServices` lists the host container keys an addon resolves; the host refuses any other key (KADK-224). Both are tier 1 only (KADK-321, KADK-225), and a table may sit at one access level only (KADK-322).
  - `@kassis/addon-sdk` exports `manifestTableAccess`, `manifestHostServices` and `AddonIsolationMode` so the host enforces the same meaning the validator checks.
  - `@kassis/addon-api`: the manifest surface diff shows `write:<table>` grants under `dataAccess` and a new `hostServices` list.
  - `@kassis/addon-testkit`: `kassis-host-conformance` adds the `isolation.*` cases. They call `POST /api/v1/adk/conformance/isolation` and fail a host that lets an addon write a readAccess table, run DDL on a table it does not own, or resolve an undeclared host service, and a host that is not in `enforce` mode. A host without that endpoint fails these cases.
- 6d688a5: Add optional `describe` and `ApprovalSummary` on `ApprovableDefinition`, and pass the approver as `ctx.principal` on the applier context. Remove `ctx.core.approvals.isEnforced`. Registration and the applier context do not include `holdIfCutOver`, `gateLegacyApproval`, `approvals.cutover`, or `fromEngine`.
- 03bcf88: Declare the host names first-party addons used through `@/` aliases, so they can import them from `@kassis/host-sdk` instead: auth, page URLs, studio page widgets, settings and i18n, reference data pickers, schema form renderers, documents, the investigation wizard and case creation, party groups, questionnaires and compliance scores. Two new modules, `@kassis/host-sdk/studio` and `@kassis/host-sdk/documents`, join the browser externals map. Types are loose for now; exact props follow per addon. The confirm dialog component is `ConfirmDialogPanel`, because `ConfirmDialog` already names the type of `confirmDialog()`.

## 0.4.0

No changes in this release.

## 0.3.0

### Minor Changes

- 8e72bcc: Publish a JavaScript build so an addon can install the SDK from GitHub Packages.
- 58c638c: Add the Tier 1 host contract on @kassis/addon-sdk (principal, serve, risk and LLM parity, jobs.host, and the rest of the CD4–CD6 surface). The fixed group publishes together as 0.2.0. Versions in package.json are already 0.2.0; do not run changeset version again before that publish.

### Patch Changes

- 09fa733: Point each KADK code's docs link at docs/developer/technical/reference/adk-error-codes.md, where the error-code page now lives.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- 7650782: Scaffold and the addon template depend on the four kit packages. The template version is the fixed-group version, and an MCP tool imports @kassis/addon-api/mcp. The air-gap bundle packs those four packages.
