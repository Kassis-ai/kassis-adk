---
id: maintainer-tools
title: Maintainer scripts
summary: Checkout wrappers for kassis-addon, client-doc sync, air-gap bundle, pack session, and tarball signing
kind: cross-cutting
group: cli
aliases: [tools/adk, airgap, air-gap, sync-client-docs, pack, sbom, sign tarball, api extractor]
touches: [cli, docs, release]
related: [addon-cli, client-docs, kit-release]
owns:
  - tools/adk/**
verified: 2026-12-08
---

# Maintainer scripts

`tools/adk/` is what you run from this checkout. Most files re-export `packages/addon-cli` or `packages/addon-api`. A few scripts exist only here because they pack or sign the kit itself.

## Start here

- `tools/adk/kassis-addon.mjs`: loads the CLI in this checkout
- `tools/adk/kassis-adk-mcp.mjs`: loads the MCP server in this checkout
- `tools/adk/sync-client-docs.mjs`: mirrors client pages into the CLI package
- `tools/adk/airgap-bundle.mjs`: offline bundle of the public tarballs
- `tools/adk/package-sbom.mjs`: CycloneDX SBOM for that bundle
- `tools/adk/pack-session.mjs`: prepack swap of publish fields
- `tools/adk/sign-tarball.mjs`: signs one packed tarball
- `tools/adk/api-surface.mjs`: regenerates API extractor reports

## Where it lives

- Shims: `scaffold.mjs`, `signManifest.mjs`, `certifyChecks.mjs`, `guardrailCatalog.mjs`, and the other one-line re-exports.
- Pack helpers: `pack-publish-fields.mjs`, `pack-install.mjs`, `run-npm.mjs`, `hostPackages.mjs`.
- Contract shims: `mandatoryContract.mjs` and `mandatoryContractParse.mjs` re-export `packages/addon-api`.

## Gotchas

- If the file is `export * from '../../packages/...'`, edit the package. A second implementation here will drift.
- `airgap-bundle.mjs`, `sync-client-docs.mjs`, `pack-session.mjs`, `sign-tarball.mjs`, `package-sbom.mjs`, and `api-surface.mjs` are the real scripts. They are not shims.
- `pack-install.mjs` imports `tools/release/adkKitReleaseLib.mjs`. Release policy stays in `kit-release`.
- Do not put coding profiles under `tools/adk`. They live in `packages/addon-api/profiles/`.

## Tests

- `__tests__/unit/backend/core/adkDistribution.test.ts`: air-gap and pack layout
- `__tests__/unit/backend/ops/kitApiReports.test.ts`: API reports
- `__tests__/unit/backend/core/packInstall.test.ts`: packed install
