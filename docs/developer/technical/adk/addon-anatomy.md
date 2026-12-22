# Addon anatomy

**Status:** GA
**Version checked:** 2026-10-28
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-12-22

## Manifest

`manifest.json` is validated as manifest v2 by `kassis-addon check`. The host runs the same check when it inspects a package and when it loads an addon, and only when `manifestVersion` is `2`. A failure uses the same KADK code as `check`. A manifest without that version keeps the previous inspect and load path. The fields an addon author sets most often:

| Field                                          | Role                                                                                                                                                                                                                  |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                           | Addon id. Routes mount at `/api/v1/addons/<id>`.                                                                                                                                                                      |
| `signing`                                      | Optional `{ alg: "ed25519", keyId }`. `keyId` is the sha256 hex of the Ed25519 SPKI DER. It is inside the signed body. A first-party manifest that still has no `signing` block verifies with the kassis current key. |
| `tier`                                         | `1` (default) or `2`. See [Tiers](./tiers.md).                                                                                                                                                                        |
| `routing.mountPath`                            | Path the host passes into `initialize()`.                                                                                                                                                                             |
| `database.ownedTables` / `database.readAccess` | Tables this addon owns, and tier 1 core tables it may only read. The host refuses a write (KADK-319) or DDL (KADK-320) on a `readAccess` table. Do not use a wildcard for a new addon.                                                                                                                                            |
| `database.writeAccess[]`                       | Tier 1 only. `{ table, justification, removalDeadline? }` for a core table the addon writes rows of. DDL stays refused. Prefer a `ctx.core` facade. See [Operators](./operators.md#addon-isolation-tier-1). |
| `database.recordCopies[]`                      | Optional. `{ store, holds, sources, access, erasure, retention }` for an owned table that keeps text taken from records. See [Search, outcome counts and proposed changes](./search-and-changes.md#copies-of-record-text-you-keep). |
| `hostServices`                                 | Tier 1 only. Host container keys the addon resolves by name, for example `caseService`. The host refuses any other key (KADK-224). |
| `permissions`                                  | Catalog entries (`{ name, displayName, … }`) in the addon permission namespace. On enable, the host registers them in core RBAC the same way it used to for v1 `definedPermissions`. The RBAC configuration screen lists them under the addon id; an administrator assigns them to roles (nothing is granted automatically). See [Permission namespaces](../addons/permission-namespaces.md). |
| `groups`                                       | Optional RBAC groups (`name`, `displayName`, `permissions[]`). Each name stays in the addon namespace; each permission must be declared in `permissions`. The host creates them empty at install (S2.12).                                             |
| `process.packs[]`                              | Optional list of pack files under `process/`. Each entry is `{ key, kind, file }`. The key stays in the addon namespace (`<id>.case.application`). The file matches `schema/process-pack.schema.json`: `name`, `references` (other pack keys, never ids), `permissions`, `resourceTypes`, and a `body` object. `kassis-addon check` rejects a key outside the namespace, a dangling reference, an undeclared permission or record type, and a file that is missing or not listed. Kinds and the host-schema gap are in `process-pack-kinds.json`. Every current kind has `schema: null` (no published JSON Schema on the template or rule row), so check warns KADK-313 and does not validate `body`. On install and update the host installs every kind in `process-pack-kinds.json` as a draft (S2.53, S2.54), in that file's order. Case templates resolve flow and lifecycle keys to ids. Provenance columns are set. List and entity templates are left inactive, rules and prompts and emails are left disabled, and a template that has a publish flag stays unpublished. An unknown kind fails the install. An update whose body changed adds a new draft and leaves the previous row, so a running case stays on the ids it started with. A clone has empty provenance and is not updated or removed. Uninstall deletes unused rows; a row a case still references is kept with `retired_at` set and an audit row. Disable does not change these rows. Studio and Settings show “Provided by addon” and Clone. Null provenance still means administrator-authored (release step `20261116-process-pack-provenance`). |
| `extends`                                      | Optional list of `ctx.extend` extension point ids the addon registers (for example `documentable`, `auditSubject`, `investigationDomain`). The host refuses a registration not named here. Tier 2 may use waves 1–6 on the tier matrix. |
| `resourceTypes[].sensitivity`                  | Codex seal level: `standard`, `confidential`, or `mnpi`. Required on every `resourceTypes` entry when `database.ownedTables` is non-empty (KADK-124). |
| `resourceTypes[].viewPermissions`              | Any one of these opens the type. List at least one: none listed means nobody (warning KADK-133). See [Search, outcome counts and proposed changes](./search-and-changes.md#who-may-open-a-record-type). |
| `resourceTypes[].searchIndex`                  | `copy`, `inPlace` or `none`. Left out means `none`: the text is not copied into the shared search index. `copy` is refused on an `mnpi` type (KADK-132). See [Search, outcome counts and proposed changes](./search-and-changes.md). |
| `resourceTypes[].aiText`                       | `true` when text of the type may be sent to a model. Left out means `false`. Refused on an `mnpi` type (KADK-132). |
| `changes.operations` / `changes.never`         | Change operations the addon offers to the search agent as drafts, and operations that may never be proposed. Keys stay in the addon namespace (KADK-130, KADK-131). |
| `ui.entryFile`                                 | Frontend bundle entry, usually `index.js`.                                                                                                                                                                            |
| `ui.runtimeLoad`                               | When true, the host loads the page from the runtime catalog instead of a static import.                                                                                                                               |
| `mcp.tools`                                    | Tool names. Tier 2 tools are forwarded. They are not imported into the host.                                                                                                                                          |

## initialize()

The loader calls `initialize()` with the platform host, the database handles, config, secrets, a logger, and `ctx`. `ctx` is the [addon context](../addons/addon-context-facades.md). Addons are not required to read `ctx`, but new code should.

Register HTTP with `host.registerRoute({ mountPath, handler })`. `mountPath` comes from the manifest. Register callable features with `host.registerCapability`. Callers use `getCapability` and must keep working when the capability is absent.

## Frontend register()

`frontend/index.ts` must export a function named `register`. The runtime loader calls `mod.register` or `mod.default.register`. It also reads `routes`. Without `register`, the page can load and still show no widgets.

```ts
import { registerExampleExtensions } from './register';
export { registerExampleExtensions };
export const register = registerExampleExtensions;
```

User-visible chrome goes through the addon i18n helpers. See [Frontend i18n](../addons/frontend-i18n.md). Do not import `i18next` from an addon.

An addon installs `@kassis/addon-api`, `@kassis/addon-sdk`, `@kassis/addon-cli`, and `@kassis/addon-testkit`. A page still imports `@kassis/host-sdk` and `@kassis/addon-ui` when it needs a component the host draws. Those imports stay external. For rung 2 and 3, `kassis-addon init` copies `vite.config.mjs`. The UI entry is `src/ui/index.ts`. The bundle is `frontend/dist/index.js`. `ui.entryFile` is `index.js`, relative to that folder. The config reads externals from `@kassis/addon-sdk/browser-externals.json`. The host serves those modules from `/host-sdk/`.

## Studio widgets

`register()` adds a widget with `addonWidgetRegistry.registerWidget(definition, lazyComponent, lazyPropertiesComponent)` from `@kassis/host-sdk`. The third argument is optional: a lazy component Studio renders in its properties panel with `AddonWidgetPropertiesProps` (`widgetId`, `config`, and `onChange`, which takes the whole new config). Without it, Studio shows no settings for the widget. The definition is `AddonWidgetDefinition`. Name the id `<addonShortId>:<slug>`. When a widget moves into an addon from somewhere else, list the ids saved templates still use in `legacyIds`. The host resolves each one to the new id.

Two optional fields tell the host how to show the widget. The addon never computes grid positions.

| Field | Meaning |
| ----- | ------- |
| `layout.defaultSpan` | Columns the card takes when the host fits a case layout to content, out of 12. The host scales it for narrower screens. |
| `layout.minSpan` | Fewest columns before the host stacks the card at full width. |
| `layout.aspectRatio` | Width divided by height. `1` keeps a map or chart square. |
| `layout.placementHint` | `lead` (beside the case description), `start`, `auto` (the default) or `end`. |
| `layout.hasOwnHeader` | The widget draws its own title bar, so the host hides the card header. |
| `domains` | Process domains, such as `fincrime`, whose Studio toolbox and New Case flow offer the widget. Leave it out to offer the widget everywhere. Saved templates resolve the widget in every domain. |

A user's own layout and a position an admin pins win over these hints. `kassis-host-conformance` fails a host whose catalog does not list every layout field under `widgets.layoutHints` and set `widgets.domains` to `true`.

```ts
addonWidgetRegistry.registerWidget(
  {
    id: 'acme:exposure-map',
    addonId: 'acme-exposure',
    name: 'Exposure map',
    icon: MapIcon,
    category: 'analytics',
    modes: ['caseForge'],
    legacyIds: ['exposure-map'],
    layout: { defaultSpan: 6, aspectRatio: 1 },
    domains: ['fincrime'],
  },
  LazyExposureMap,
  LazyExposureMapProperties
);
```

The widget component receives `AddonWidgetRenderProps`: the placed `widget`, its merged `config`, the case as `caseData` (missing in Studio), and `isEditing` or `isPreview` when Studio renders it. Show sample content when there is no case. Everything else a widget needs comes from `@kassis/host-sdk`, never from Kassis source paths:

| Need | Import |
| ---- | ------ |
| Case View context | `useCaseViewActions`, `useCaseViewRedaction` (offer no local actions while `isRedacted`), `useCaseExtractionOptional`, `CaseExtractionOverview`, `CaseNetworkGraphCard` |
| Signed-in user and watch lists | `User.me()`, `WatchList.filter()` |
| Market data | `marketDataAPI`, a read-only client for the Market Data Core routes; calls fail when that addon is not installed |
| Properties panel fields | `BufferedInput`, `BufferedTextarea` (call `onCommit` after a pause or on blur), plus the UI kit, including `Slider` |
| Helpers | `cn`, `getRiskBadgeClass`, `getSeverityBadgeClass`, `sanitizeHttpUrl` (before rendering a link from data), `logger` |

## Template

`kassis-addon init` copies `templates/kassis-addon` and fills `publisher`, the addon id, and tier.

| Path                            | Role                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `manifest.json`                 | Tier 2 unless publisher `kassis` passes `--tier=1`. `hostApi` is `^1.0.0`. Tier 2 includes `resources.memoryMb` (128) and `health.path` (`/health`); the supervisor refuses a tier 2 addon without memory. `entrypoints.main` is `dist/server/index.js`. `signing` is omitted until `sign`. A publisher other than `kassis` cannot use tier 1, and the id is prefixed with `<publisher>-` when it does not already start with that prefix. Declares `audit.actions`, `events.publishes` (with `events/*.schema.json`), `jobs.types`, and `prompts.keys` for the names exercised in `test/server.test.ts`, so offline tests match what the host enforces. |
| `package.json`                  | `build`, `build:server`, `build:ui`, `test`, `check`, and `certify`. Depends on `@kassis/addon-api`, `@kassis/addon-sdk`, and `@kassis/addon-testkit`, and on `@kassis/addon-cli` for commands. Each `@kassis` range is `^__KIT_VERSION__` in the template. `init` and the kit release replace that token with the kit version being published. |
| `tsconfig.json`                 | Typecheck for `src`. It does not emit JavaScript.                                                                                                                                                                                                                                                                                                                                                                                          |
| `src/server/index.ts`           | `defineAddon({ initialize })` from `@kassis/addon-sdk`. The host still calls the exported `initialize`. A record type passed to `defineRecordType` requires `canAccess`, `onDelete`, `sensitivity` (`standard`, `confidential`, or `mnpi`), and `auditSubject`. A manifest slice with a non-empty `database.ownedTables` requires `data.retention`. Missing one of those is a type error. `check` reports KADK-124 (sensitivity) and KADK-309 (retention) for the same manifest rules. |
| `src/ui/index.ts`               | `routes` and `register`. Copied for rung 2 and rung 3.                                                                                                                                                                                                                                                                                                                                                                                     |
| `frontend/dist/index.js`        | UI bundle. `ui.entryFile` is `index.js` inside this folder. Present after build when the rung has a UI.                                                                                                                                                                                                                                                                                                                                    |
| `test/server.test.ts`           | Calls `createTestContext({ manifestPath })` from `@kassis/addon-testkit`. No database; undeclared facade names fail like the host.                                                                                                                                                                                                                                                                                                                                                                     |
| `migrations/`                   | Rung 3 only. Each `*.up.sql` has a `*.down.sql`.                                                                                                                                                                                                                                                                                                                                                                                           |
| `.github/workflows/certify.yml` | Installs, builds, tests, checks, and certifies.                                                                                                                                                                                                                                                                                                                                                                                            |
| `REQUIREMENTS.md`               | Structured requirements (YAML front matter, `FR-*` / `NFR-*` rows, scaffold examples). Replace with your BRD for real addons.                                                                                                                                                                                                                                                                                                              |
| `PLAN.md`                       | One rung per requirement row: `configuration`, `extension-point`, `facade`, `own-code`, or `gap`. `kassis-addon plan` writes the split to `.kassis/evidence/requirement-mapping.json`. `certify` fails when a row has no rung.                                                                                                                                                                                                              |
| `GAPS.md`                       | Blocked Must requirements and the platform capability needed to unblock them. Naming a Must id here satisfies `kassis-addon requirements`.                                                                                                                                                                                                                                                                                                 |
| `TEST-REPORT.md`                | Platform prerequisite checks (P1–P3) and acceptance test evidence (AT-*).                                                                                                                                                                                                                                                                                                                                                                   |
| `.gitignore`                    | `dist`, `frontend/dist`, `.kassis/evidence`, `node_modules`.                                                                                                                                                                                                                                                                                                                                                                               |

Rung 1, the default, is the server only. Rung 2 adds the UI. Rung 3 adds the UI and `migrations/`. `npm run build` prints `dist/server/index.js` and, when the UI entry exists, `frontend/dist/index.js`. The build fails when `initialize` is missing, and when the UI was built and `register` is missing. The server bundle is ESM and leaves `@kassis/*` external. The UI bundle leaves the modules in `browser-externals.json` external.

## Changelog

| Date       | Change                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-22 | Manifest v2 adds the optional `database.recordCopies[]` (KADK-323, KADK-324). |
| 2026-12-22 | A `resourceTypes[]` entry without `viewPermissions` is open to nobody. `kassis-addon check` warns with KADK-133. |
| 2026-12-22 | Manifest v2 adds `resourceTypes[].searchIndex`, `resourceTypes[].aiText` and `changes`, and the `extends` ids `changeOperation`, `indexText` and `outcomeCounts`. All are optional and closed when left out. |
| 2026-12-15 | Manifest v2 adds tier 1 `database.writeAccess[]` and `hostServices`. `database.readAccess` is read only. A table sits at one access level (KADK-322). Tier 2 cannot declare either field (KADK-321, KADK-225). |
| 2026-12-12 | `AddonWidgetDefinition` adds `layout` (Bento layout hints) and `domains`. `registerWidget` takes an optional properties panel component. Host conformance checks the catalog's `widgets` section (Studio S15). |
| 2026-12-12 | `@kassis/host-sdk` adds widget render props, Case View context, `User`, `WatchList`, `marketDataAPI`, `Slider`, buffered inputs and helpers, so Studio widgets can live in addons. Host conformance checks each name. |
| 2026-12-07 | The template depends on `@kassis/addon-api`, `@kassis/addon-sdk`, `@kassis/addon-cli`, and `@kassis/addon-testkit`. The version token is filled from the kit version. UI runtime imports stay `@kassis/host-sdk` and `@kassis/addon-ui`. |
| 2026-11-16 | `importQuestionnairePack` keeps its domain-and-kind reuse and now records a disposer. Disable retires a pack that call created and leaves a reused pack in place (S2.26). |
| 2026-11-16 | Pack update adds a new draft when the body changes and leaves the previous row. Clone clears provenance. Uninstall deletes unused rows and sets `retired_at` on rows a case still uses, with an audit event. Release step `20261116-process-pack-retired`. Studio and Case Lifecycle settings show the addon label and Clone (S2.55). |
| 2026-11-16 | `kassis-addon check` and `certify` fail a manifest v2 addon whose `canAccess` returns true or only throws, or whose `onDelete` is empty or only throws (KADK-729–732). `scaffold record-type` throws from both handlers until they are replaced. Enable uses the same rule. |
| 2026-11-16 | Install and update also create list, entity, dashboard and data-flow templates, policy, flag, QA and compliance rules, and questionnaire, prompt and email templates as drafts. Existing `source_key` rows are left unchanged. `importQuestionnairePack`, `registerPromptPack` and `registerInvestigationTemplate` stay on the host (S2.54). |
| 2026-11-16 | Install and update create kind-1 process packs as drafts: case template, flow template and lifecycle policy. Pack keys resolve to ids. Provenance columns are set. Nothing is published. Other kinds fail the install until they have an installer (S2.53). |
| 2026-11-16 | `process.packs[]` and `process/*.json` are the process pack format. `kassis-addon check` validates keys, references, permissions and record types offline. No kind has a host JSON Schema yet; those gaps are recorded in `process-pack-kinds.json` and warned as KADK-313 (S2.52). |
| 2026-11-16 | Release step `20261116-process-pack-provenance` adds nullable `source_addon`, `source_key` and `source_version` on core template and rule tables for future process packs (S2.51). After `20261027-list-schema`, `public.list_templates` and `public.policy_rules` are views over `addon_list_management`; the step alters those base tables and rebuilds the views. Apply the step before a backend that writes those columns. |
| 2026-11-16 | `kassis-addon plan` maps each requirement row in `PLAN.md` and writes `.kassis/evidence/requirement-mapping.json`; `certify` fails on KADK-720/721/722 (S2.48). |
| 2026-11-16 | `kassis-addon requirements` traces Must rows in `REQUIREMENTS.md` to `test/` or `GAPS.md` and writes `.kassis/evidence/requirements-coverage.json`; `certify` fails on KADK-719 (S2.39). |
| 2026-11-16 | `kassis-addon scaffold --kind=record-type` emits `defineRecordType` with access, delete, sensitivity and retention stubs, wave 1 `ctx.extend` registrations, and four failing tests the author must replace (S2.20). |
| 2026-11-16 | SDK `defineAddon` and `defineRecordType`: a record type requires `canAccess`, `onDelete`, `sensitivity`, and an audit subject; owned tables require `data.retention` at the type level. The template entry uses `defineAddon` (S2.17). |
| 2026-11-16 | RBAC role editor groups manifest-registered permissions under the addon id (`permissions.category`); assignable in the picker without automatic role grants (S2.10). |
| 2026-11-16 | Host install creates manifest `groups[]` as empty core RBAC groups (`groups.owner_addon`). Update reconciles the permission list and keeps members. Uninstall removes the groups, memberships and direct grants (S2.12). |
| 2026-11-16 | Optional manifest `groups[]`: namespaced group slugs and permission lists validated like `requiredPermissions` (KADK-122, KADK-123). |
| 2026-11-16 | Manifest v2 adds `extends[]` and fixes `resourceTypes[].sensitivity` to `standard`, `confidential`, or `mnpi`; sensitivity is required when `database.ownedTables` is set (KADK-124). |
| 2026-11-16 | Package inspect and addon load refuse a `manifestVersion: 2` manifest with the same KADK code as `kassis-addon check`.                                              |
| 2026-11-16 | Integration proof (`templateAddonPermissionProof.integration.test.ts`): template v2 permissions register in RBAC and gate addon routes instead of `system.admin` (B13 / S1.04). |
| 2026-11-16 | Route and MCP gates read manifest v2 `permissions` objects (`{ name }`) for mount-level checks, not only string entries (B13 / S1.03).                               |
| 2026-11-16 | Tier 1 and tier 2 start paths register manifest v2 `permissions` objects in the core permission catalog (B13 / S1.02).                                            |
| 2026-11-16 | The template manifest declares audit, event, job, and prompt names used in `test/server.test.ts`, plus `events/started.schema.json` for the sample publish call.   |
| 2026-11-16 | `createTestContext` reads the manifest and refuses undeclared facade names with the same KADK codes as the host. See [Testing](./testing.md).                    |
| 2026-11-16 | `init` copies `REQUIREMENTS.md`, `GAPS.md`, and `TEST-REPORT.md` shaped after BRD-ADK-001, including scaffold-kind requirement examples.                            |
| 2026-10-28 | The tier 2 template sets `resources.memoryMb` to 128 and `health.path` to `/health`. The host refuses a tier 2 addon without memory.                                |
| 2026-10-28 | Manifest v2 may carry `signing.keyId`, covered by the signature.                                                                                                    |
| 2026-10-28 | `ui.entryFile` is `index.js`, relative to `frontend/dist`. A path with a slash is KADK-504. The catalog strips a leading `frontend/dist/`.                          |
| 2026-10-28 | The template server bundle is `dist/server/index.js`. The UI bundle is `frontend/dist/index.js`. Rung 1 is server only, rung 2 adds UI, and rung 3 adds migrations. |
