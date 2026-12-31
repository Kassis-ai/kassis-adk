---
id: addon-sdk
title: Addon SDK
summary: Public addon types, defineAddon, manifest v2 schema and validator, KADK codes, and the guardrail catalogue
kind: core
group: contract
aliases:
  [
    addon-sdk,
    @kassis/addon-sdk,
    AddonContext,
    defineAddon,
    manifest,
    manifest v2,
    KADK,
    guardrails,
    tier matrix,
    readAccess,
    writeAccess,
    hostServices,
    isolation,
    ApprovableDefinition,
    ApprovalSummary,
    describe,
    registerApprovable,
    approvals,
    AddonCaller,
    caller,
    outcome counts,
    registerOutcomeCounts,
    index text,
    registerIndexText,
    searchIndex,
    aiText,
    change operation,
    registerChangeOperation,
    preview and apply,
    change batch,
    applyAll,
    viewer analytics,
    consumeFor,
    hostFeatures,
    semantic search,
    search agent,
    viewPermissions,
    canAccessOwner,
    owner type,
    closed defaults,
  ]
touches: [packages, contract, tests, docs]
related: [addon-api, addon-testkit]
owns:
  - packages/addon-sdk/**
verified: 2026-12-22
---

# Addon SDK

`@kassis/addon-sdk` is the public addon contract for types, the manifest schema, and error codes. It resolves `dist/` on purpose. Build it before a consumer imports it.

## Start here

- `packages/addon-sdk/src/index.ts`: public exports
- `packages/addon-sdk/src/define/defineAddon.ts`: `defineAddon`
- `packages/addon-sdk/src/context/addonContext.ts`: `AddonContext`
- `packages/addon-sdk/src/manifest/validateManifestV2.ts`: manifest v2 validator
- `packages/addon-sdk/src/manifest/manifestV2Schema.ts`: schema builder
- `packages/addon-sdk/guardrails.json`: guardrail catalogue
- `packages/addon-sdk/schema/addon-manifest.v2.schema.json`: published manifest schema
- `packages/addon-sdk/codes/kadk-codes.json`: KADK error codes

## Where it lives

- Context facades: `packages/addon-sdk/src/context/`. Tier 1 members are split across `tier1PlatformMembers.ts`, `tier1DirectTypes.ts`, and `tier1HostTypes.ts`. Additive typed Prisma-style model delegates and runtime host context live in `typedDataClient.ts` (`AddonModelDelegate`, `AddonTypedDataClient`, `AddonCapabilityConsumer`, `AddonRuntimeHostContext`).
- Manifest rules: `packages/addon-sdk/src/manifest/`. `manifestV2Isolation.ts` holds the `readAccess` / `writeAccess` / `hostServices` rules and the `manifestTableAccess` and `manifestHostServices` resolvers a host enforces.
- Extension points: `packages/addon-sdk/src/extend/`. Approval registration is `approvableContract.ts` (`ApprovableDefinition`, optional `describe`, `ApprovalSummary`). Fail-closed approval guard helper is `approvalGuard.ts` (`createApprovalGuardClient`, `createApprovalHoldNotice`, `isApprovalHoldResult`, `APPROVAL_UNAVAILABLE_KEY`, `APPROVAL_UNAVAILABLE_MESSAGE`).
- Search agent contract (2026-12-22): `context/addonCaller.ts` (`AddonCaller`, `assertUserCaller`, `AddonContractError`), `extend/searchContract.ts` (outcome counts, index text), `extend/changeContract.ts` (`defineChangeOperation`, preview and apply, `changePreviewMismatches`), `extend/changeBatch.ts` (the optional batch form: `defineChangeBatch`, `applyAll`, local references `$changeRef`, `changeBatchIssues`, `changeBatchOutcome`; a batch is applied or held as a whole; `batchContentToConfirm` in `changeContract.ts` is what a host hashes for several changes), `extend/analyticsContract.ts` (`viewerScopedAnalytics`), `context/capabilityCaller.ts` (`callerOnlyCapability`; `consumeFor` is on `CapabilitiesFacade` in `runtimeFacades.ts`), `extend/hostFeatures.ts` (`HOST_FEATURE_IDS`, `unknownHostFeaturesOf`). Manifest side: `manifest/manifestV2Contributions.ts` holds the `changes`, `searchIndex` and `aiText` rules and the `manifestRecordTextPolicy` and `manifestChangePolicy` resolvers a host enforces. They read a stored manifest defensively: a level they cannot read is sealed, and a type listed twice gets the most closed reading. Client page: `docs/developer/technical/adk/search-and-changes.md`.
- Closed defaults: `manifest/manifestV2Access.ts` (KADK-133, `manifestRecordViewPolicy`) and `extend/ownerContributions.ts` (`canAccessOwner(caller, ownerId, action)` on documents, party links and flags, `ownerAccessAllows`, KADK-229 as the warning and KADK-625 as the host's refusal).
- Data catalogues: `tier-matrix.json`, `banned-dependencies.json`, `browser-externals.json`, `process-pack-kinds.json` beside `package.json`. Every `@kassis/host-sdk` subpath declared in addon-api (`/studio` and `/documents` since 2026-12-16) needs a row in `browser-externals.json`.
- Docs: `docs/developer/technical/adk/tiers.md` and `docs/developer/technical/reference/adk-error-codes.md`.

## Gotchas

- This package must not import another kit package, the host, or Node built-ins. `npm run ci:packages:addon-sdk-boundary` fails the build.
- The committed entry points at `dist/`. Other kit packages point at `src/` until prepack. Do not "fix" this one to match them.
- A new guardrail key has to exist in `guardrails.json` and in the coding profile. `npm run ci:adk:guardrails-catalog` checks both.
- Host interfaces the frontend compiles against live in `packages/addon-api/src/host/`, not here.
- `manifestV2Rules.ts` is on the size baseline. New manifest rules go in a focused module called from `validateManifestV2.ts`, as `manifestV2Isolation.ts` does.
- The search agent additions are optional members (`registerOutcomeCounts?`, `registerIndexText?`, `registerChangeOperation?`, `consumeFor?`): a host of host API 1 may not have them. Do not make them required inside major 1. Their tier matrix rows stay `tier2: false` until a host forwards them, because a host checks its tier 2 allow-list against the `tier2: true` rows.
- Every handler of that contract takes the caller as an argument, and no caller is an error (KADK-618), never "everyone". Manifest defaults are closed: no `searchIndex` means not copied, no `aiText` means not sent to a model. Keep new handlers and fields to both rules.
- `validateManifestV2` issues refuse a package on the host whatever their severity. A finding that must not stop an install is a function of its own, as `manifestAccessFindings` is.
- A new `extends` id goes in `MANIFEST_EXTEND_POINT_IDS` and in the schema enum in the same order, and in the CLI `discovery/extension-points.json`.
- `describe` on `registerApprovable` is optional. Title and `labelKey` values are i18n keys. The applier and the outcome hooks receive `ApprovalApplierContext`; `ctx.principal` is the approver. The facade is `guard`, `registerApplier`, and `applyRegistered`. Do not put a cutover switch or a legacy apply flag back on this contract.

## Tests

- `__tests__/unit/backend/contracts/addonSdk/defineAddon.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/manifestV2Validation.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/manifestIsolation.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/searchAgentContract.test.ts` (types in `fixtures/searchAgentContract.fixture.ts`, compiled by `addonSdkTypes.test.ts`)
- `__tests__/unit/backend/contracts/addonSdk/closedDefaults.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/changeBatch.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/addonSdkBoundary.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/approvalGuard.test.ts` (types in `fixtures/cmfTypedDataClient.fixture.ts`, compiled by `addonSdkTypes.test.ts`)
- `__tests__/unit/backend/contracts/addonSdk/guardrailCatalog.test.ts`
