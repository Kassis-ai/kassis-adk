# @kassis/addon-api

## 0.6.0

### Minor Changes

- 32b8f37: Closed access defaults, additive in host API 1. An addon that installs today still installs.
  
  - A `resourceTypes[]` entry that lists no `viewPermissions` is open to nobody. `kassis-addon check` warns with KADK-133. `manifestRecordViewPolicy` and `manifestAccessFindings` give a host the same reading, and `validateManifestV2` is unchanged. New host feature `records.viewPermissions`, refused with KADK-622.
  - `registerDocumentable`, `registerLinkable` and `registerFlaggable` take an optional `canAccessOwner(caller, ownerId, action)`, where `action` is `view` or `edit`. Without a rule nobody may open what hangs on the record: `ownerAccessFinding` reports the warning KADK-229, and a host that lists the feature refuses each read and write with KADK-625. `ownerAccessAllows` is the decision a host enforces. New host features `owners.access` and `owners.flagAccess`.
  - `@kassis/addon-testkit`: `exerciseOutsiders` runs every handler and route of every declared record type as two people who may not open the record and as one who may. The first outsider holds no permission. The second holds the type's view permissions and is not on the record, so a handler that checks the permission and never the record fails. The whole answer is read: a count or a facet is an answer, and a refusal that carries more than a code and a message is an issue. `kassis-host-conformance` probes the new features, including `records.outsider`, only on a host that lists them. The fake `guards.permission` and `guards.anyOf` throw when no permission is named. The host refuses an empty `anyOf` the same way, and an empty `permission` only when a request arrives.
  - `manifestSurface` and `diffManifestSurface` show record text that leaves the addon and changes it may draft, as `index:<type>=copy`, `ai:<type>` and `propose:<key>` in `dataAccess`. A manifest without those fields gives the same output as before.
- 05f5880: Add batched additive host API 1 contracts (CMF-08, CMF-07, CMF-17).
  
  - **CMF-08 (`@kassis/addon-sdk`)**: Add pure TypeScript fail-closed approval guard helpers (`APPROVAL_UNAVAILABLE_KEY`, `APPROVAL_UNAVAILABLE_MESSAGE`, `createApprovalHoldNotice`, `isApprovalHoldResult`, `createApprovalGuardClient`, and supporting types including `ApprovalGuardClientInput`, `ApprovalGuardClientOptions`, `ApprovalGuardClient`, `ApprovalGuardEngineLike`, `ApprovalGuardActor`, `ApprovalHoldResult`, and `ApprovalHoldNotice`). The existing facade-level `ApprovalGuardInput` in `coreFacades.ts` is unchanged.
  - **CMF-07 (`@kassis/addon-sdk`)**: Add additive typed Prisma-style delegate and runtime host context types (`AddonModelDelegate`, `AddonTypedDataClient`, `AddonCapabilityConsumer`, and `AddonRuntimeHostContext`) without altering `AddonTier1DataClient` or `AddonContext`.
  - **CMF-17 (`@kassis/addon-api`)**: Add typed host↔addon DOM event bridge contract (`events.ts`, re-exported from `@kassis/addon-api/host` and declared on `@kassis/host-sdk`): `hostEvents`, `HostEventBus`, `HostEventMap`, `HostEventName`, `HostEventHandler`, `DocumentFieldHighlightDetail`, `HighlightRecordRef`, `SearchHighlightDetail`, `RiskSnapshotEventDetail` (extending the existing `RiskSnapshotCurrentDetail`), and `DateFormatChangedDetail`.
- 237edca: The contract no longer describes a person by a role label. Access comes from permissions: use `hasPermission` in a page and `ctx.users.hasPermission` on the server. Host API stays 1.
  
  - `@kassis/addon-api`: `CaseChatWidgetProps.currentUser` no longer declares `user_role` and `role`. The host widget does not read them. An addon that writes either name in an object literal for that prop removes it. This is a removal from a public type, so it is a breaking bump of the 0.x line.
  - `@kassis/addon-cli`, event catalogue of `list_events` and `get_event_schema`: `iam.user.created` and `iam.user.updated` version 2 have no `role`, which was required in version 1. `iam.permission_cache.invalidated` version 2 has no `role`. The 31 events that carried an optional `actor.roles` move to their next version without it. A subscriber that read either field stops reading it and asks for the permission it needs. The version a host emits is the one in its own schema files.
  - `@kassis/addon-cli`, client docs: the tiers page says that an addon's service account carries no role name and holds no permission until an operator grants one.

## 0.5.0

### Minor Changes

- 346de9a: Addon isolation contract for tier 1 addons, additive in host API 1.
  
  - Manifest v2: `database.readAccess` is read only. The host refuses a write (KADK-319) or DDL (KADK-320) on those tables. A new optional `database.writeAccess[]` (`{ table, justification, removalDeadline? }`) declares a justified row-write grant on a core table; DDL stays refused. A new optional `hostServices` lists the host container keys an addon resolves; the host refuses any other key (KADK-224). Both are tier 1 only (KADK-321, KADK-225), and a table may sit at one access level only (KADK-322).
  - `@kassis/addon-sdk` exports `manifestTableAccess`, `manifestHostServices` and `AddonIsolationMode` so the host enforces the same meaning the validator checks.
  - `@kassis/addon-api`: the manifest surface diff shows `write:<table>` grants under `dataAccess` and a new `hostServices` list.
  - `@kassis/addon-testkit`: `kassis-host-conformance` adds the `isolation.*` cases. They call `POST /api/v1/adk/conformance/isolation` and fail a host that lets an addon write a readAccess table, run DDL on a table it does not own, or resolve an undeclared host service, and a host that is not in `enforce` mode. A host without that endpoint fails these cases.
- a2e4e40: Align host declarations with the running platform. Pass sort, limit and options to Party.listPage, check entity IDs before use, supply a case title, and use the actual flag, chat and settings props. Read email query data, approval queues and toast records separately from action handles. Menu selection callbacks receive native events.
- 03bcf88: Declare the host names first-party addons used through `@/` aliases, so they can import them from `@kassis/host-sdk` instead: auth, page URLs, studio page widgets, settings and i18n, reference data pickers, schema form renderers, documents, the investigation wizard and case creation, party groups, questionnaires and compliance scores. Two new modules, `@kassis/host-sdk/studio` and `@kassis/host-sdk/documents`, join the browser externals map. Types are loose for now; exact props follow per addon. The confirm dialog component is `ConfirmDialogPanel`, because `ConfirmDialog` already names the type of `confirmDialog()`.
- ce1f75c: Use React 19 function component types for dialog, menu, hover card, popover, select and tooltip roots. Their props are unchanged.
- 550c1f5: `StudioMode` no longer lists `dataBuilder`. Kassis removed the Studio data-flow designer (data flows are built in Piper), so a widget declaring that mode was never shown. Addon widgets declare `caseForge`, `dashForge`, `docForge` or `pageForge`.

## 0.4.0

### Minor Changes

- 473ea47: `@kassis/host-sdk` declares what an addon-owned Studio widget needs from the host, so widgets can move out of Kassis core. Widget components get `AddonWidgetRenderProps`. Case View context: `useCaseViewActions`, `useCaseViewRedaction`, `useCaseExtractionOptional`, `CaseExtractionOverview` and `CaseNetworkGraphCard`. Directory: `User.me()` and `WatchList.filter()`. Market data: `marketDataAPI`, a read-only client for the Market Data Core routes. UI and helpers: `Slider`, `BufferedInput`, `BufferedTextarea`, `cn`, `getRiskBadgeClass`, `getSeverityBadgeClass`, `sanitizeHttpUrl` and `logger`. `AddonWidgetPropertiesProps` moves to the same module as the render props. Host conformance requires every new runtime name in the `@kassis/host-sdk` export list.
- 473ea47: Studio widgets can declare Bento layout hints and the process domains they belong to. `AddonWidgetDefinition` adds `layout` (`defaultSpan`, `minSpan`, `aspectRatio`, `placementHint`, `hasOwnHeader`) and `domains`. Both are optional, so existing widgets keep working. `AddonWidgetRegistry.registerWidget` takes an optional third argument, a lazy properties panel component that Studio renders with `AddonWidgetPropertiesProps`. Host conformance adds `ui-registration.widget-layout`: the host catalog must list every layout hint under `widgets.layoutHints` and set `widgets.domains` to `true`.

### Patch Changes

- 1ffef34: Add the local ADK page so an end user can order BRDs, plug in an agent, accept a plan, and ship from the page. Scanned PDFs are read from the page image. Settings hold the addons folder and the agent, each new addon is its own folder, and a saved addon can be reopened or unpublished. A new addon route includes a screen component so the host can render it.

## 0.3.0

### Minor Changes

- 489b4cd: Add `@kassis/addon-api`, which now owns the protocol, the MCP tool contract, the verification public key, and the publisher trust seed. `@kassis/adk-protocol` and `@kassis/mcp-contract` re-export it and are deprecated for one minor release.
- bcbb525: Move the mandatory contract and coding profiles into @kassis/addon-api, and the command library into @kassis/addon-cli. @kassis/adk-core re-exports the old paths for one minor.
- 6092656: Declare the addon host contract on `@kassis/addon-api/host`, and under the runtime import names `@kassis/host-sdk` and `@kassis/addon-ui`. The host still serves the implementation. `browser-externals.json` stays the import map. Needs Joe's review of this surface.

### Patch Changes

- 9f0172a: Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- ff49130: The kit release signs the addon coding profile with the kit publisher key and promotes version 3 to the default profile. The key is a repository secret. Git keeps the unsigned draft until that key exists.
