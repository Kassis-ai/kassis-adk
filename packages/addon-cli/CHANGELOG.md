# @kassis/addon-cli

## 0.6.0

### Minor Changes

- 32b8f37: Closed access defaults, additive in host API 1. An addon that installs today still installs.
  
  - A `resourceTypes[]` entry that lists no `viewPermissions` is open to nobody. `kassis-addon check` warns with KADK-133. `manifestRecordViewPolicy` and `manifestAccessFindings` give a host the same reading, and `validateManifestV2` is unchanged. New host feature `records.viewPermissions`, refused with KADK-622.
  - `registerDocumentable`, `registerLinkable` and `registerFlaggable` take an optional `canAccessOwner(caller, ownerId, action)`, where `action` is `view` or `edit`. Without a rule nobody may open what hangs on the record: `ownerAccessFinding` reports the warning KADK-229, and a host that lists the feature refuses each read and write with KADK-625. `ownerAccessAllows` is the decision a host enforces. New host features `owners.access` and `owners.flagAccess`.
  - `@kassis/addon-testkit`: `exerciseOutsiders` runs every handler and route of every declared record type as two people who may not open the record and as one who may. The first outsider holds no permission. The second holds the type's view permissions and is not on the record, so a handler that checks the permission and never the record fails. The whole answer is read: a count or a facet is an answer, and a refusal that carries more than a code and a message is an issue. `kassis-host-conformance` probes the new features, including `records.outsider`, only on a host that lists them. The fake `guards.permission` and `guards.anyOf` throw when no permission is named. The host refuses an empty `anyOf` the same way, and an empty `permission` only when a request arrives.
  - `manifestSurface` and `diffManifestSurface` show record text that leaves the addon and changes it may draft, as `index:<type>=copy`, `ai:<type>` and `propose:<key>` in `dataAccess`. A manifest without those fields gives the same output as before.
- 237edca: The contract no longer describes a person by a role label. Access comes from permissions: use `hasPermission` in a page and `ctx.users.hasPermission` on the server. Host API stays 1.
  
  - `@kassis/addon-api`: `CaseChatWidgetProps.currentUser` no longer declares `user_role` and `role`. The host widget does not read them. An addon that writes either name in an object literal for that prop removes it. This is a removal from a public type, so it is a breaking bump of the 0.x line.
  - `@kassis/addon-cli`, event catalogue of `list_events` and `get_event_schema`: `iam.user.created` and `iam.user.updated` version 2 have no `role`, which was required in version 1. `iam.permission_cache.invalidated` version 2 has no `role`. The 31 events that carried an optional `actor.roles` move to their next version without it. A subscriber that read either field stops reading it and asks for the permission it needs. The version a host emits is the one in its own schema files.
  - `@kassis/addon-cli`, client docs: the tiers page says that an addon's service account carries no role name and holds no permission until an operator grants one.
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
- Updated dependencies [237edca]
- Updated dependencies [32b8f37]
  - @kassis/addon-api@0.6.0
  - @kassis/addon-sdk@0.6.0
  - @kassis/addon-testkit@0.6.0
  - @kassis/adk-protocol@0.6.0
  - @kassis/adk-ui@0.6.0

## 0.5.0

### Patch Changes

- a981b28: The CLI reference now says that `kassis-addon test` runs `npm install` when `node_modules` is missing, then runs `node --experimental-strip-types --test`. It also notes that `certify` runs `test` after `build`, so the first `certify` on a fresh addon records a failed build.
- 0976b00: Let pending command output finish writing so scripts receive complete JSON on failure.
- 9bc8a56: Document the public tier 2 preview, the supported local features and the separate private Kassis lab for conformance.
- Updated dependencies [346de9a]
- Updated dependencies [6d688a5]
- Updated dependencies [539046f]
- Updated dependencies [a2e4e40]
- Updated dependencies [03bcf88]
- Updated dependencies [41ed084]
- Updated dependencies [ce1f75c]
- Updated dependencies [550c1f5]
  - @kassis/addon-sdk@0.5.0
  - @kassis/addon-api@0.5.0
  - @kassis/addon-testkit@0.5.0
  - @kassis/adk-protocol@0.5.0
  - @kassis/adk-ui@0.5.0

## 0.4.0

### Patch Changes

- 1ffef34: Add the local ADK page so an end user can order BRDs, plug in an agent, accept a plan, and ship from the page. Scanned PDFs are read from the page image. Settings hold the addons folder and the agent, each new addon is its own folder, and a saved addon can be reopened or unpublished. A new addon route includes a screen component so the host can render it.
- Updated dependencies [1ffef34]
- Updated dependencies [473ea47]
- Updated dependencies [473ea47]
  - @kassis/addon-api@0.4.0
  - @kassis/adk-protocol@0.4.0
  - @kassis/adk-ui@0.4.0
  - @kassis/addon-testkit@0.4.0
  - @kassis/addon-sdk@0.4.0

## 0.3.0

### Minor Changes

- 8e72bcc: Publish the CLI package with a JavaScript entry that does not launch the command.
- 58c638c: Add the Tier 1 host contract on @kassis/addon-sdk (principal, serve, risk and LLM parity, jobs.host, and the rest of the CD4–CD6 surface). The fixed group publishes together as 0.2.0. Versions in package.json are already 0.2.0; do not run changeset version again before that publish.
- bcbb525: Move the mandatory contract and coding profiles into @kassis/addon-api, and the command library into @kassis/addon-cli. @kassis/adk-core re-exports the old paths for one minor.

### Patch Changes

- 30da756: The published `./cli/kassis-addon` and `./cli/kassis-adk-mcp` entries include a types condition. They are command scripts. The release type check no longer fails them for having no types.
- 7743e3a: The install guide now records the SHA-256 of the current Kassis release public key.
- d363da4: Rung 2 and 3 scaffolds include `src/ui/host-modules.d.ts`, so `import … from '@kassis/host-sdk'` typechecks against the host contract in `@kassis/addon-api`. The host still serves that module at runtime.
- 9f0172a: Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- 377dac2: Document the four kit packages, the publisher trust seed in @kassis/addon-api, release.yml, the next channel, and the API report gate.
- 2596449: A next-channel kit version is written into scaffold dependencies as an exact version. A caret range on `0.2.0-next-<sha>` also matches the stable `0.2.0` release, so `npm install` would skip the snapshot.
- b291da3: Add `npm run publish:packages` maintainer workflow documented in `docs/publishing.md`.
- 7650782: Scaffold and the addon template depend on the four kit packages. The template version is the fixed-group version, and an MCP tool imports @kassis/addon-api/mcp. The air-gap bundle packs those four packages.
- Updated dependencies [489b4cd]
- Updated dependencies [8e72bcc]
- Updated dependencies [8e72bcc]
- Updated dependencies [58c638c]
- Updated dependencies [0d87070]
- Updated dependencies [bcbb525]
- Updated dependencies [455dfba]
- Updated dependencies [6092656]
- Updated dependencies [83f01f1]
- Updated dependencies [09fa733]
- Updated dependencies [9f0172a]
- Updated dependencies [e4cb317]
- Updated dependencies [caf62f2]
- Updated dependencies [ff49130]
- Updated dependencies [7650782]
  - @kassis/addon-api@0.3.0
  - @kassis/adk-protocol@0.3.0
  - @kassis/addon-sdk@0.3.0
  - @kassis/addon-testkit@0.3.0
