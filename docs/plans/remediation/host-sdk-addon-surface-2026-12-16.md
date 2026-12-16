# Host SDK names for first-party add-ons (K0 proposal)

**Status:** Approved by Joe on 2026-12-16 (see Decisions). K0a declared the names on 2026-12-16 (not released yet). Kassis decision D2 (2026-12-16) routes every new `@kassis/host-sdk` name through this kit first.
**Kassis plan:** `docs/plans/remediation/addon-kit-conformance-2026-12-16.md` in the Kassis repo (rows K0 to K9).
**What review decides:** for each area, whether the names below join the contract in `packages/addon-api/src/host/runtimeModules.d.ts` (with their interfaces in the named contract file), or the add-on is changed instead.

<!-- feature-tracker:start reviewed=2026-12-16 evidence=kassis-conformance-120-after-scanner-fix -->

| **Feature Name** | **Description** | **Status** | **Work Involved / Complexity** | **Dependencies** |
| ---------------- | --------------- | ---------- | ------------------------------ | ---------------- |
| K0 Review of this proposal | Joe approves or trims each area below. | 🟢 Completed | Joe approved on 2026-12-16: all 9 areas (87 names) and the D1 peers; loose placeholder types for components first, exact props per area later; documents on a new `@kassis/host-sdk/documents` subpath; first-party add-ons keep using `@kassis/addon-types` for shared constants and helpers. | None |
| K0a Contract declarations | Declare the approved names in `runtimeModules.d.ts` and add their interfaces; add a changeset. | 🟢 Completed | Declared 2026-12-16 with loose types: new `host/` files `auth.ts`, `navigation.ts`, `studio.ts`, `platform.ts`, `pickers.ts`, `schemaForms.ts`, `documentWorkspace.ts`, `investigations.ts`, `groups.ts`, `workflow.ts`, plus `QuestionsRunner` in `questionnaires.ts`. Modules in `runtimeModulesAddonSurface.d.ts` (`build.mjs` ships it), new `@kassis/host-sdk/studio` and `/documents` in `browser-externals.json`, 85 host conformance rows in `contractSymbolsAddonSurface.mjs`, API report, minor changeset for addon-api and addon-sdk. Left: kit release, then the Kassis pin bump, which must land with the Kassis K1 to K9 exports or host conformance fails. | K0 |
| K0b Peer dependencies on host-sdk | Kassis `@kassis/host-sdk` declares `react-i18next`, `i18next` and `@tanstack/react-query` as peers (Kassis decision D1). | 🔴 Not Started | Kassis side; listed here so the contract review sees it. | K0 |

<!-- feature-tracker:end -->

## Before and after (ROI)

Before values counted on 2026-12-16 from `runtimeModules.d.ts` on kit `main` and from the Kassis add-ons.

<!-- roi-table:start reviewed=2026-12-16 -->

| **Area** | **Before** | **After** | **Change** | **Basis** | **Phases** |
| -------- | ---------- | --------- | ---------- | --------- | ---------- |
| Host SDK names in the contract for first-party add-on needs | 2 of 87 | 87 of 87 (declared 2026-12-16) | 85 more | Counted | K0a |
| Kassis add-on imports of host source (KADK-201) | 120 | 0 once Kassis rows K1 to K9 and the M rows land | 120 fewer | Counted / Target | K0, K0a |
| Lines of code added | 0 | About 840 lines in `packages/addon-api/src/host/` (10 new files plus the second ambient module file) and 94 lines of conformance rows | About 930 lines more | Counted | K0a |
| Cost | 0 | 1 review hour, about 1 day for declarations, 1 kit release | 2 rows | Counted / Estimated | All |

<!-- roi-table:end -->

## Why

Kassis's first-party add-ons still import Kassis source directly (`@/…`, kit rule KADK-201): 117 imports of 37 host modules after the Kassis Wave 1 moves, plus 3 more that the fixed import scanner on branch `fix/conformance-scanner-template-text` now finds. The code that can move into an add-on or into `@kassis/addon-types` has moved. What is left has to stay in the host: auth, Studio page hosting, documents, pickers backed by host reference data, schema forms, case and investigation flows. Each needs a published name.

## Summary

| **Area** | **Names** | **Kassis add-on rows it unblocks** |
| -------- | --------- | ------------------------- |
| K1 Auth | 3 | M-AML, M-CR, M-IP, M-LM, M-PM |
| K2 Navigation and layout | 5 | M-AML, M-CR, M-IP, M-PM |
| K3 Studio page widgets | 22 | M-CR, M-LM, M-PM |
| K4 Platform registrations | 5 | M-CR, M-DI, M-IP |
| K5 Reference data and pickers | 11 | M-AML, M-CR, M-IP, M-LM, M-PM |
| K6 Schema forms | 4 | M-AML, M-IP, M-LM, M-PM |
| K7 Documents | 17 | M-CR, M-DI, M-PM |
| K8 Investigations and cases | 14 | M-CR, M-IP |
| K9 Groups, workflow, questionnaires, compliance | 6 | M-CR, M-DI, M-PM |
| **Total** | **87** | |

`PartyCollectionSource` is already declared; Kassis only has to export it. Correction found in K0a: `ConfirmDialog` is the type of `confirmDialog()`, not the dialog component, so the component is declared as `ConfirmDialogPanel`. `PartyFormRenderer` is already exported by Kassis.

## Decisions

Joe answered the review questions on 2026-12-16:

1. **Names and peers:** all 9 areas and all 87 names are approved, with `react-i18next`, `i18next` and `@tanstack/react-query` as peers of `@kassis/host-sdk`.
2. **Component props:** declare components with loose placeholder types first, so the Kassis add-on work can start; tighten each area's props in a later change.
3. **Documents:** publish the 17 document names on a new `@kassis/host-sdk/documents` subpath.
4. **`@kassis/addon-types`:** first-party add-ons keep taking shared constants and small helpers from it; those need no contract names.

## Questions for review (answered above)

1. **Pickers and `react-i18next` (K5).** Seven host components import `react-i18next`. Kassis decision D1 makes `react-i18next`, `i18next` and `@tanstack/react-query` peers of `@kassis/host-sdk`. Does the kit accept those peers on the host runtime surface?
2. **Component props.** For components (`DocumentManager`, `InvestigationWizard`, the pickers, `SchemaFormRenderer`), should the contract declare full props interfaces now, or `ComponentType<Record<string, unknown>>`-style placeholders first, as `uiPrimitives.ts` did for some primitives?
3. **Documents subpath (K7).** A new `@kassis/host-sdk/documents` subpath, or the root module?
4. **Investigation domains.** Kassis moved them to `@kassis/addon-types`; no contract name is needed. Confirm the kit is fine with first-party add-ons depending on `@kassis/addon-types`.

## Names by area

Kind is `value` or `type`, read from the Kassis source; review should confirm it. "Default export today" means the add-on imports a default and the contract would name it.

### K1 Auth

**Module:** `@kassis/host-sdk`. **Contract file:** new `host/auth.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `useAuth` | value | `@/shared/auth/AuthGuards` | aml-txn-bridge, control-room, investigation-panel |  |
| `getAuthHeaders` | value | `@/shared/lib/authHeaders` | control-room, party-management |  |
| `getAuthToken` | value | `@/shared/lib/authHeaders` | control-room, party-management |  |

### K2 Navigation and layout

**Module:** `@kassis/host-sdk`. **Contract file:** `host/utilities.ts`, `host/uiPrimitives.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `createCaseUrl` | value | `@/shared/utils` | control-room, investigation-panel, party-management |  |
| `createInvestigationUrl` | value | `@/shared/utils` | control-room, investigation-panel, party-management |  |
| `createPageUrl` | value | `@/shared/utils` | control-room, investigation-panel, party-management |  |
| `LAYOUT` | value | `@/shared/constants/uiConstants` | investigation-panel |  |
| `NavigationControls` | value | `@/shared/components/NavigationControls` | aml-txn-bridge | Default export today; export by name |

### K3 Studio page widgets

**Module:** new `@kassis/host-sdk/studio`. **Contract file:** new `host/studio.ts`; `PartyCollectionSource` already in `host/slots.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `HostContext` | type | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `HostContextProvider` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `PageCardShell` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `PageWidgetDefinition` | type | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `buildPageCardShellActions` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `buildPageCardShellState` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `createPageWidget` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `registerWidgetComponents` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `usePageCardRegistration` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `usePageRuntime` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `usePageWidgetSelection` | value | `@/features/studio/pageWidgetHost` | control-room, list-management, party-management |  |
| `ListCollectionSource` | type | `@/shared/platform/hostStudioSources` | list-management, party-management |  |
| `PartyCollectionSource` | type | `@/shared/platform/hostStudioSources` | list-management, party-management | Already declared |
| `getListCollectionSource` | value | `@/shared/platform/hostStudioSources` | list-management, party-management |  |
| `getPartyCollectionSource` | value | `@/shared/platform/hostStudioSources` | list-management, party-management |  |
| `registerListCollectionSource` | value | `@/shared/platform/hostStudioSources` | list-management, party-management |  |
| `useHostListCollection` | value | `@/shared/platform/hostStudioSources` | list-management, party-management |  |
| `useHostPartyList` | value | `@/shared/platform/hostStudioSources` | list-management, party-management |  |
| `registerStudioPageWidget` | value | `@/shared/platform/hostStudioPageWidgets` | list-management, party-management |  |
| `useCrossWidgetFilter` | value | `@/shared/hooks/crossWidgetFilter` | list-management, party-management |  |
| `useListCollectionFilter` | value | `@/shared/hooks/crossWidgetFilter` | list-management, party-management |  |
| `usePartyCollectionFilter` | value | `@/shared/hooks/crossWidgetFilter` | list-management, party-management |  |

### K4 Platform registrations

**Module:** `@kassis/host-sdk`, `@kassis/host-sdk/i18n` (`getI18n`). **Contract file:** `host/slots.ts`, `host/locales.ts`, new `host/settings.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `listManagementApi` | value | `@/shared/services/listManagementApi` | control-room | Default export today; export by name |
| `settingsService` | value | `@/features/settings/public` | document-intelligence, investigation-panel |  |
| `getI18n` | value | `@/i18n/i18nRuntime` | investigation-panel |  |
| `registerHostGraphApi` | value | `@/shared/platform/hostGraphApi` | investigation-panel |  |
| `registerHostRiskCalculation` | value | `@/shared/platform/hostRiskCalculation` | investigation-panel |  |

### K5 Reference data and pickers

**Module:** `@kassis/host-sdk`. **Contract file:** new `host/pickers.ts` (reference data client included); the component is `ConfirmDialogPanel`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `EmployeeMultiSelect` | value | `@/shared/components/EmployeeMultiSelect` | control-room | Default export today; export by name |
| `OrgUnitSelect` | value | `@/shared/components/OrgUnitSelect` | control-room, party-management | Default export today; export by name |
| `OrgUnitMultiSelect` | value | `@/shared/components/OrgUnitMultiSelect` | control-room | Default export today; export by name |
| `referenceDataClient` | value | `@/shared/services/referenceDataClient` | control-room, investigation-panel | Default export today; export by name |
| `getCurrencies` | value | `@/shared/services/referenceDataClient` | control-room, investigation-panel |  |
| `listOrgUnits` | value | `@/shared/services/referenceDataClient` | control-room, investigation-panel |  |
| `CountrySelect` | value | `@/shared/components/CountrySelect` | investigation-panel, list-management, party-management |  |
| `ConfirmDialog` | value | `@/shared/ui/ConfirmDialog` | aml-txn-bridge | Declared as `ConfirmDialogPanel` (`ConfirmDialog` is already the `confirmDialog()` type) |
| `useOrgUnitSearch` | value | `@/shared/hooks/useReference` | control-room |  |
| `EmployeeSelect` | value | `@/shared/components/EmployeeSelect` | control-room | Default export today; export by name |
| `JobTitleSelect` | value | `@/shared/components/JobTitleSelect` | party-management | Default export today; export by name |

### K6 Schema forms

**Module:** `@kassis/host-sdk`. **Contract file:** new `host/schemaForms.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `SchemaStepSummaryTarget` | value | `@/shared/components/schemaForm/SchemaFormRenderer` | investigation-panel, list-management, party-management |  |
| `SchemaFormRenderer` | value | `@/shared/components/schemaForm/SchemaFormRenderer` | investigation-panel, list-management, party-management | Default export today; export by name |
| `SchemaDetailRenderer` | value | `@/shared/components/schemaForm/SchemaDetailRenderer` | aml-txn-bridge | Default export today; export by name |
| `PartyFormRenderer` | value | `@/shared/components/schemaForm/form/PartyFormRenderer` | party-management |  |

### K7 Documents

**Module:** new `@kassis/host-sdk/documents`. **Contract file:** `host/documents.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `DocumentJsonValue` | type | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `DocumentManager` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `DocumentSearchRecord` | type | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `DocumentTagPicker` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `PreviewDocument` | type | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `PreviewModal` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `askDocumentQuestion` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `chatQuery` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `createEntry` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `deleteEntry` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `deleteKbDocument` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `listEntries` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `listKbDocuments` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `uploadKbDocument` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `useDocumentSearch` | value | `@/features/documents` | control-room, document-intelligence, party-management |  |
| `analyzeDocument` | value | `@/features/documents` | document-intelligence |  |

### K8 Investigations and cases

**Module:** `@kassis/host-sdk/caseWorkspace`. **Contract file:** `host/caseWorkspace.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `InvestigationFloatingWidget` | value | `@/features/investigations` | control-room, investigation-panel |  |
| `InvestigationWizard` | value | `@/features/investigations` | control-room, investigation-panel |  |
| `InvestigationWizardData` | type | `@/features/investigations` | control-room, investigation-panel |  |
| `getSafeNotesPanelLayout` | value | `@/features/investigations` | control-room, investigation-panel |  |
| `investigationWizardAPI` | value | `@/features/investigations` | control-room, investigation-panel |  |
| `toTitleCase` | value | `@/features/investigations` | control-room, investigation-panel |  |
| `useInvestigationNotifications` | value | `@/features/investigations` | control-room, investigation-panel |  |
| `UploadFile` | value | `@/shared/api` | investigation-panel |  |
| `runAiOperation` | value | `@/shared/api` | investigation-panel |  |
| `CaseAnnotations` | value | `@/features/cases` | investigation-panel |  |
| `createCaseFromInvestigation` | value | `@/features/cases` | investigation-panel |  |
| `handleCaseCreationError` | value | `@/features/cases` | investigation-panel |  |
| `resolveInheritedJurisdictionCode` | value | `@/features/cases` | investigation-panel |  |
| `sanitizeRiskScoreInput` | value | `@/features/cases` | investigation-panel |  |

### K9 Groups, workflow, questionnaires, compliance

**Module:** `@kassis/host-sdk`, `@kassis/host-sdk/entities` (groups). **Contract file:** `host/entities.ts`, `host/questionnaires.ts`, new `host/workflow.ts`, `host/risk.ts`.

| **Name** | **Kind** | **Kassis source today** | **Used by** | **Note** |
| -------- | -------- | ----------------------- | ----------- | -------- |
| `validateTemplateData` | value | `@/features/workflow` | document-intelligence, party-management |  |
| `GroupDetailPanel` | value | `@/features/groups` | party-management |  |
| `PartyGroup` | value | `@/features/groups` | party-management |  |
| `useGroupCreator` | value | `@/features/groups` | party-management |  |
| `QuestionsRunner` | value | `@/features/questionnaires` | control-room, party-management |  |
| `ComplianceScore` | value | `@/features/compliance` | party-management |  |
