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
  ]
touches: [packages, contract, tests, docs]
related: [addon-api, addon-testkit]
owns:
  - packages/addon-sdk/**
verified: 2026-12-18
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

- Context facades: `packages/addon-sdk/src/context/`. Tier 1 members are split across `tier1PlatformMembers.ts`, `tier1DirectTypes.ts`, and `tier1HostTypes.ts`.
- Manifest rules: `packages/addon-sdk/src/manifest/`. `manifestV2Isolation.ts` holds the `readAccess` / `writeAccess` / `hostServices` rules and the `manifestTableAccess` and `manifestHostServices` resolvers a host enforces.
- Extension points: `packages/addon-sdk/src/extend/`. Approval registration is `approvableContract.ts` (`ApprovableDefinition`, optional `describe`, `ApprovalSummary`).
- Data catalogues: `tier-matrix.json`, `banned-dependencies.json`, `browser-externals.json`, `process-pack-kinds.json` beside `package.json`. Every `@kassis/host-sdk` subpath declared in addon-api (`/studio` and `/documents` since 2026-12-16) needs a row in `browser-externals.json`.
- Docs: `docs/developer/technical/adk/tiers.md` and `docs/developer/technical/reference/adk-error-codes.md`.

## Gotchas

- This package must not import another kit package, the host, or Node built-ins. `npm run ci:packages:addon-sdk-boundary` fails the build.
- The committed entry points at `dist/`. Other kit packages point at `src/` until prepack. Do not "fix" this one to match them.
- A new guardrail key has to exist in `guardrails.json` and in the coding profile. `npm run ci:adk:guardrails-catalog` checks both.
- Host interfaces the frontend compiles against live in `packages/addon-api/src/host/`, not here.
- `manifestV2Rules.ts` is on the size baseline. New manifest rules go in a focused module called from `validateManifestV2.ts`, as `manifestV2Isolation.ts` does.
- `describe` on `registerApprovable` is optional. Title and `labelKey` values are i18n keys. The applier and the outcome hooks receive `ApprovalApplierContext`; `ctx.principal` is the approver. The facade is `guard`, `registerApplier`, and `applyRegistered`. Do not put a cutover switch or a legacy apply flag back on this contract.

## Tests

- `__tests__/unit/backend/contracts/addonSdk/defineAddon.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/manifestV2Validation.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/manifestIsolation.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/addonSdkBoundary.test.ts`
- `__tests__/unit/backend/contracts/addonSdk/guardrailCatalog.test.ts`
