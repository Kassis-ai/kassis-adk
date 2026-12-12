---
id: compat-packages
title: Compatibility re-exports
summary: Deprecated @kassis/adk-core, @kassis/adk-protocol, and @kassis/mcp-contract re-export the current packages for one minor
kind: core
group: compat
aliases:
  [
    adk-core,
    @kassis/adk-core,
    adk-protocol,
    @kassis/adk-protocol,
    mcp-contract,
    @kassis/mcp-contract,
    deprecated,
    re-export,
  ]
touches: [packages, contract, cli]
related: [addon-api, addon-cli]
owns:
  - packages/adk-core/**
  - packages/adk-protocol/**
  - packages/mcp-contract/**
verified: 2026-12-12
---

# Compatibility re-exports

Three packages stay published so existing imports keep working for one minor. New code imports `@kassis/addon-api`, `@kassis/addon-cli`, or `@kassis/addon-api/mcp`.

## Start here

- `packages/adk-core/src/index.ts`: re-exports the command library
- `packages/adk-core/src/mandatory-contract.mjs`: re-exports the mandatory contract
- `packages/adk-core/src/testing.ts`: re-exports `@kassis/addon-cli/testing`
- `packages/adk-core/src/cli/kassis-addon.mjs`: re-exports the CLI entry
- `packages/adk-protocol/src/index.mjs`: re-exports the protocol
- `packages/mcp-contract/src/index.ts`: re-exports the MCP contract
- `packages/adk-core/profiles`: link to `packages/addon-api/profiles/`

## Where it lives

- Each package is a thin `src/` plus `build.mjs`. Behavior lives in `addon-api` or `addon-cli`.
- Profiles: edit `packages/addon-api/profiles/`. The adk-core path is a link, not a second copy.

## Gotchas

- Do not add features here. Add them in the package these files re-export, then re-export the new name if an old import path must keep it.
- `packages/adk-core/profiles` and the addon-api profiles are the same files. A second hand-written copy will drift.
- Without symlink support (`core.symlinks=false`) the link is a text file. `build.mjs` then copies from `packages/addon-api/profiles`; tests that read through the link still fail locally.
- They share one version with the rest of the fixed group. See `kit-release`.

## Tests

- `__tests__/unit/backend/core/adkCliPackageEntries.test.ts`: old import paths still resolve
- `__tests__/unit/backend/core/kitVersion.test.ts`: one version across the group
