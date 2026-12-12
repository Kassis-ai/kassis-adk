---
id: addon-api
title: Addon contract
summary: Protocol, content hash, signatures, publisher trust, MCP tools, host interfaces, and the mandatory contract
kind: core
group: contract
aliases:
  [
    addon-api,
    widget layout hints,
    widget render props,
    host-sdk exports,
    marketDataAPI,
    AddonWidgetDefinition,
    domains,
    @kassis/addon-api,
    protocol,
    content hash,
    publisher trust,
    trust seed,
    verification key,
    host interfaces,
    mandatory contract,
    coding profile,
  ]
touches: [packages, contract, docs]
related: [addon-sdk, compat-packages, kit-release]
owns:
  - packages/addon-api/**
verified: 2026-12-12
---

# Addon contract

`@kassis/addon-api` is the contract an addon and the host share. `@kassis/adk-protocol` and `@kassis/mcp-contract` only re-export it. See `compat-packages`.

## Start here

- `packages/addon-api/src/protocol/index.mjs`: public protocol entry
- `packages/addon-api/src/protocol/addonContentHash.mjs`: content hash and UI content hash
- `packages/addon-api/src/protocol/signatureVerify.mjs`: Ed25519 verify
- `packages/addon-api/src/protocol/publisherTrust.mjs`: trust evaluation
- `packages/addon-api/src/host/index.ts`: host interfaces addon frontends compile against
- `packages/addon-api/src/mcp/index.ts`: MCP tool contract
- `packages/addon-api/src/mandatory-contract/mandatoryContract.mjs`: mandatory contract
- `packages/addon-api/trust/publisher-trust.json`: trust seed shipped in the package

## Where it lives

- Protocol: `packages/addon-api/src/protocol/`. Canonical JSON is `canonicalJson.mjs`. Evidence summary is `evidenceSummary.mjs`.
- Trust seed and key: `packages/addon-api/trust/publisher-trust.json` and `packages/addon-api/keys/addon_verification_public.key`.
- Coding profiles: `packages/addon-api/profiles/`. The signed profile is `addon-coding-agent.json`. The unsigned draft is `addon-coding-agent.v3.draft.json`.
- Host facades: `packages/addon-api/src/host/`. One file per surface (`approvals.ts`, `documents.ts`, `entities.ts`, and the rest).
- Studio widget contract: `packages/addon-api/src/host/registries.ts` (`AddonWidgetDefinition`, `legacyIds`) and `widgetLayout.ts` (Bento `layout` hints and `domains`). Host conformance checks them in `packages/addon-testkit/src/conformance/ui-registration/widgetContract.mjs`.
- Host SDK names for addon-owned widgets: render and properties props in `widgetProps.ts`, Case View context in `caseView.ts`, `marketDataAPI` in `marketData.ts`, helpers (`cn`, badge classes, `sanitizeHttpUrl`, `logger`) in `utilities.ts`, `User` and `WatchList` in `entities.ts`. Every host-sdk name must be listed in `runtimeModules.d.ts` and, for runtime names, in `packages/addon-testkit/src/conformance/contractSymbols.mjs`.
- Docs: `docs/developer/technical/adk/signing-and-trust.md`.

## Gotchas

- Do not edit the trust seed or the verification public key. There is no host copy to keep in sync.
- `packages/adk-core/profiles` is a link to `packages/addon-api/profiles/`. Edit the addon-api files.
- `tools/adk/mandatoryContract.mjs` re-exports this package. Change the package, not the wrapper.
- A signature or export change needs a new `etc` API report and a changeset. The gate regenerates the report from `tools/ci/check-kit-api-reports.mjs`.
- Inside this checkout the package entry is `src/`. Published `publishConfig` points at `dist/`.

## Tests

- `__tests__/unit/backend/core/adkSigningGoldenVectors.test.ts`: signatures and content hash
- `__tests__/unit/backend/core/canonicalJson.test.ts`: canonical JSON
- `__tests__/unit/backend/core/evidenceSummary.test.ts`: deployment evidence
- `__tests__/unit/backend/core/adkMandatoryContract.test.ts`: mandatory contract
