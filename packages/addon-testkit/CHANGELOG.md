# @kassis/addon-testkit

## 0.5.0

### Minor Changes

- 346de9a: Addon isolation contract for tier 1 addons, additive in host API 1.
  
  - Manifest v2: `database.readAccess` is read only. The host refuses a write (KADK-319) or DDL (KADK-320) on those tables. A new optional `database.writeAccess[]` (`{ table, justification, removalDeadline? }`) declares a justified row-write grant on a core table; DDL stays refused. A new optional `hostServices` lists the host container keys an addon resolves; the host refuses any other key (KADK-224). Both are tier 1 only (KADK-321, KADK-225), and a table may sit at one access level only (KADK-322).
  - `@kassis/addon-sdk` exports `manifestTableAccess`, `manifestHostServices` and `AddonIsolationMode` so the host enforces the same meaning the validator checks.
  - `@kassis/addon-api`: the manifest surface diff shows `write:<table>` grants under `dataAccess` and a new `hostServices` list.
  - `@kassis/addon-testkit`: `kassis-host-conformance` adds the `isolation.*` cases. They call `POST /api/v1/adk/conformance/isolation` and fail a host that lets an addon write a readAccess table, run DDL on a table it does not own, or resolve an undeclared host service, and a host that is not in `enforce` mode. A host without that endpoint fails these cases.
- 6d688a5: Add optional `describe` and `ApprovalSummary` on `ApprovableDefinition`, and pass the approver as `ctx.principal` on the applier context. Remove `ctx.core.approvals.isEnforced`. Registration and the applier context do not include `holdIfCutOver`, `gateLegacyApproval`, `approvals.cutover`, or `fromEngine`.

### Patch Changes

- 539046f: The conformance import check reads imports from the TypeScript syntax tree instead of a token scan. Text in strings, templates, comments and JSX is no longer reported as an undeclared package (KADK-205), for example `${base}/lists/${id}/import-csv`. Real imports the token scan could lose track of, such as `await import('...')` and an import further down a file, are now reported.
- 41ed084: Build the lab addon's server, MCP and UI entries before signing the archive. Check the caller's ingest permission before accepting SWIFT messages.
- Updated dependencies [346de9a]
- Updated dependencies [6d688a5]
- Updated dependencies [03bcf88]
  - @kassis/addon-sdk@0.5.0

## 0.4.0

### Minor Changes

- 473ea47: `@kassis/host-sdk` declares what an addon-owned Studio widget needs from the host, so widgets can move out of Kassis core. Widget components get `AddonWidgetRenderProps`. Case View context: `useCaseViewActions`, `useCaseViewRedaction`, `useCaseExtractionOptional`, `CaseExtractionOverview` and `CaseNetworkGraphCard`. Directory: `User.me()` and `WatchList.filter()`. Market data: `marketDataAPI`, a read-only client for the Market Data Core routes. UI and helpers: `Slider`, `BufferedInput`, `BufferedTextarea`, `cn`, `getRiskBadgeClass`, `getSeverityBadgeClass`, `sanitizeHttpUrl` and `logger`. `AddonWidgetPropertiesProps` moves to the same module as the render props. Host conformance requires every new runtime name in the `@kassis/host-sdk` export list.
- 473ea47: Studio widgets can declare Bento layout hints and the process domains they belong to. `AddonWidgetDefinition` adds `layout` (`defaultSpan`, `minSpan`, `aspectRatio`, `placementHint`, `hasOwnHeader`) and `domains`. Both are optional, so existing widgets keep working. `AddonWidgetRegistry.registerWidget` takes an optional third argument, a lazy properties panel component that Studio renders with `AddonWidgetPropertiesProps`. Host conformance adds `ui-registration.widget-layout`: the host catalog must list every layout hint under `widgets.layoutHints` and set `widgets.domains` to `true`.

### Patch Changes

- @kassis/addon-sdk@0.4.0

## 0.3.0

### Minor Changes

- 8e72bcc: Publish a JavaScript build so an addon test can import the testkit from GitHub Packages.
- 58c638c: Add the Tier 1 host contract on @kassis/addon-sdk (principal, serve, risk and LLM parity, jobs.host, and the rest of the CD4–CD6 surface). The fixed group publishes together as 0.2.0. Versions in package.json are already 0.2.0; do not run changeset version again before that publish.
- 455dfba: Add `runHostConformance({ baseUrl, token })` and the `kassis-host-conformance` CLI. The Kassis live lab calls that CLI with `--base-url` and `--token`. The published package also includes the `acme-swift-approval` fixture.

### Patch Changes

- 0d87070: Host conformance follows `export*from` shims with the spaces removed, which is how a minifier writes the import-map entry. The export names are still read from the chunk that shim points at.
- 83f01f1: Host conformance checks runtime names against the import-map module's export list. Production serves `/host-sdk/*.js` as `export *` onto a minified chunk, so a text search of that file does not see the export names.
- 9f0172a: Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- caf62f2: The kit release can ship a lab-signed `acme-swift-approval.addon` and `lab-publisher.pub` in the testkit package. The lab key is separate from the production publisher trust seed.
- 7650782: Scaffold and the addon template depend on the four kit packages. The template version is the fixed-group version, and an MCP tool imports @kassis/addon-api/mcp. The air-gap bundle packs those four packages.
- Updated dependencies [8e72bcc]
- Updated dependencies [58c638c]
- Updated dependencies [09fa733]
- Updated dependencies [e4cb317]
- Updated dependencies [7650782]
  - @kassis/addon-sdk@0.3.0
