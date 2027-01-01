# @kassis/addon-testkit

## 0.6.0

### Minor Changes

- 32b8f37: Closed access defaults, additive in host API 1. An addon that installs today still installs.
  
  - A `resourceTypes[]` entry that lists no `viewPermissions` is open to nobody. `kassis-addon check` warns with KADK-133. `manifestRecordViewPolicy` and `manifestAccessFindings` give a host the same reading, and `validateManifestV2` is unchanged. New host feature `records.viewPermissions`, refused with KADK-622.
  - `registerDocumentable`, `registerLinkable` and `registerFlaggable` take an optional `canAccessOwner(caller, ownerId, action)`, where `action` is `view` or `edit`. Without a rule nobody may open what hangs on the record: `ownerAccessFinding` reports the warning KADK-229, and a host that lists the feature refuses each read and write with KADK-625. `ownerAccessAllows` is the decision a host enforces. New host features `owners.access` and `owners.flagAccess`.
  - `@kassis/addon-testkit`: `exerciseOutsiders` runs every handler and route of every declared record type as two people who may not open the record and as one who may. The first outsider holds no permission. The second holds the type's view permissions and is not on the record, so a handler that checks the permission and never the record fails. The whole answer is read: a count or a facet is an answer, and a refusal that carries more than a code and a message is an issue. `kassis-host-conformance` probes the new features, including `records.outsider`, only on a host that lists them. The fake `guards.permission` and `guards.anyOf` throw when no permission is named. The host refuses an empty `anyOf` the same way, and an empty `permission` only when a request arrives.
  - `manifestSurface` and `diffManifestSurface` show record text that leaves the addon and changes it may draft, as `index:<type>=copy`, `ai:<type>` and `propose:<key>` in `dataAccess`. A manifest without those fields gives the same output as before.
- 32b8f37: Addon contract for the search agent, additive in host API 1. Every addition is optional. A host lists the features it enforces in `hostFeatures` of `GET /api/v1/adk/catalog`, and an addon that uses none of them loads as before.
  
  - `@kassis/addon-sdk`: `AddonCaller` is who asked, passed to every new handler as an argument. `assertAddonCaller` and `assertUserCaller` refuse a missing caller with KADK-618: no caller is an error, never "everyone".
  - Outcome counts (`search.outcomeCounts`): `ctx.extend.registerOutcomeCounts?` takes a `count(caller, query)` handler that returns how past records of a type ended, grouped by declared outcome and reason codes, counted as the asking user.
  - Text for the search index (`search.indexText`): manifest `resourceTypes[].searchIndex` (`copy`, `inPlace`, `none`; left out means `none`) and `resourceTypes[].aiText` (left out means `false`). `ctx.extend.registerIndexText?` hands the host passages with the parent record, dates, status and a content hash. The host stores no access decision and asks the record's own access check when a passage is shown, or sent to a model for a person's answer. A sealed type (`mnpi`) cannot declare `copy` or `aiText` (KADK-132), and a type must state `standard` or `confidential` to let text out. `manifestRecordTextPolicy` resolves the closed defaults for a host: a stored level it cannot read, such as `MNPI`, is sealed, and a type listed twice gets the most closed reading.
  - Change operations (`changes.operations`): manifest `changes.operations` and `changes.never`. `ctx.extend.registerChangeOperation?` takes an operation with a `preview(caller, request)` step that changes nothing and an `apply(caller, confirmed)` step that rechecks access and reports applied, sent for approval, skipped or failed. An operation cannot be registered without both steps (the type, `defineChangeOperation`, and KADK-228). A preview must answer the request: the same operation and target, and only fields listed in `fields` (`changePreviewMismatches`, KADK-623). `previewContentToConfirm` names what a host hashes. New codes KADK-130, KADK-131, KADK-226, KADK-227, KADK-619. `manifestChangePolicy` resolves the lists for a host.
  - Several changes at once (`changes.batch`): an operation may carry an optional `batch` made with `defineChangeBatch`. Its `applyAll(caller, batch)` takes the confirmed changes of one proposal for one record and one target version and writes all or none in one transaction. A later change names a record an earlier one creates with `{ "$changeRef": "<ref>" }`, which the addon resolves to the id its own write made (`resolveChangeLocalRefs`). `preview` gets an optional third argument with the earlier changes. `changeBatchIssues` and `changeBatchResultIssues` are the host's checks, KADK-624 the refusal. A batch with a change that needs approval is held as a whole: nothing is applied until its one approval request is approved (`changeBatchOutcome`). What a host hashes for several changes is the ordered list of local name and shown content (`batchContentToConfirm`), so a reordered or renamed list counts as changed. Without a batch form the host applies one change at a time and tells the person. There is no batch across addons.
  - Analytics by viewer (`analytics.viewer`): `AnalyticsPullArgs.viewer` and `viewerScopedAnalytics`, which refuses a pull without a signed-in viewer.
  - Capabilities with a caller (`capabilities.caller`): `CapabilityProvision.forCaller`, `callerRequired`, `callerOnlyCapability` and `ctx.capabilities.consumeFor?(principal, capabilityId)`. The `forCaller` of `callerOnlyCapability` refuses a missing caller with KADK-618.
  - New `extends` ids `changeOperation`, `indexText`, `outcomeCounts`. New tier matrix rows for the four methods, tier 1 only. `HOST_FEATURE_IDS`, `HOST_FEATURE_METHODS` and `hostFeaturesOf` name the features, and `unknownHostFeaturesOf` lists what a catalog names that the kit does not know. KADK-620 and KADK-621 are the refusals for record text that may not be indexed or sent to a model.
  - `@kassis/addon-testkit`: `kassis-host-conformance` adds the `contracts.*` cases. A feature the host does not list passes untested and the host is not called. A listed feature is probed through `POST /api/v1/adk/conformance/contracts` and fails a host that runs a handler without a user, copies text of an in-place or sealed type, shows a passage or sends it to a model without asking the record's access check, registers an operation without a preview, stores a preview of another operation or target, proposes an operation listed in `changes.never`, or applies an unconfirmed proposal. The request carries a second, stored manifest whose sealed types say `copy` and `aiText: true`, one of them written `MNPI`: a host that reads a stored manifest by its own words fails. A feature id the kit does not know is named in the detail of `contracts.features`. New offline helpers `exerciseOutcomeCounts`, `exerciseChangeOperation`, `exerciseChangeBatch`, `exerciseViewerAnalytics`, `indexRecordTextIssues`, `testCaller` and `testServiceCaller`. The test context has `capabilities.consumeFor`.
  - `@kassis/addon-cli`: `list_extension_points` lists the three new points, and the client docs gain the page "Search, outcome counts and proposed changes".

### Patch Changes

- Updated dependencies [32b8f37]
- Updated dependencies [05f5880]
- Updated dependencies [32b8f37]
  - @kassis/addon-sdk@0.6.0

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
