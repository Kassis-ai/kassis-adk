---
id: addon-cli
title: kassis-addon CLI
summary: kassis-addon and kassis-adk-mcp command line, command library, scaffold, certify, BRD plan, and the local page host
kind: core
group: cli
aliases:
  [
    addon-cli,
    @kassis/addon-cli,
    kassis-addon,
    kassis-adk-mcp,
    scaffold,
    certify,
    doctor,
    BRD,
    requirements,
    dev host,
  ]
touches: [packages, cli, docs, tests]
related: [adk-ui, addon-template, shipped-skills, maintainer-tools, client-docs]
owns:
  - packages/addon-cli/**
verified: 2026-12-08
---

# kassis-addon CLI

`@kassis/addon-cli` is the command line and the library behind it. The checkout wrappers in `tools/adk/` load this package. They are not a second implementation.

## Start here

- `packages/addon-cli/src/kit/cli/kassis-addon.mjs`: argv, help, and dispatch
- `packages/addon-cli/src/kit/runCommand.ts`: one command in, a result out; it does not print or exit
- `packages/addon-cli/src/kit/index.ts`: public exports of the command library
- `packages/addon-cli/src/kit/engine/scaffold.mjs`: copies the addon template into an empty directory
- `packages/addon-cli/src/kit/brd/buildPlan.ts`: turns an accepted BRD into a plan
- `packages/addon-cli/src/kit/uiHost.ts`: wires the local page to these commands
- `packages/addon-cli/bin/kassis-addon.mjs`: published bin
- `tools/adk/kassis-addon.mjs`: wrapper used inside this checkout

## Where it lives

- Commands: `packages/addon-cli/src/kit/`. Project commands are `projectCommands.ts` and `packageCommand.ts`. Dev host is `devHost.ts`.
- Engine: `packages/addon-cli/src/kit/engine/`. Signing, certify, budgets, guardrails, and the scaffold live here.
- BRD: `packages/addon-cli/src/kit/brd/`. Questions, order check, and PDF text extraction.
- MCP: `packages/addon-cli/src/kit/cli/kassis-adk-mcp.mjs`, `mcpServer.ts`, and `mcpDiscovery.ts`.
- Event catalogue: `packages/addon-cli/src/kit/discovery/platform-events.json`. Edited by hand. Kassis compares each schema with its own host file, so content and `version` must match it. A removed field needs the next `version`.
- Client-doc mirror: `packages/addon-cli/src/kit/client-docs/`. Search index: `packages/addon-cli/src/kit/discovery/docs-index.json`.
- Prepack: `packages/addon-cli/prepack.mjs` writes gitignored `lib/`.

## Flow

`kassis-addon <command>` → `kassis-addon.mjs` → `runCommand.ts` → the matching module → a `CommandResult`.

## Gotchas

- Edit `packages/addon-cli/src/kit/`. A `tools/adk/*.mjs` file that only re-exports the engine is a shim.
- `lib/` is prepack output. Do not edit it and do not commit it.
- The local page does not reimplement commands. It calls `uiHost.ts`, which calls this library. Sign and deploy run from ship.
- After a client page edit, run `node tools/adk/sync-client-docs.mjs` so the mirror matches. `maintainers.md` is excluded.
- Adding a command means the argv list in `kassis-addon.mjs`, a branch in `runCommand.ts`, help text, and `docs/developer/technical/adk/cli-reference.md`.

## Tests

- `__tests__/unit/backend/core/adkCli.test.ts`: command dispatch
- `__tests__/unit/backend/core/adkInit.test.ts`: init
- `__tests__/unit/backend/core/adkScaffoldRoute.test.ts`: scaffold kinds, one file per kind
- `__tests__/unit/backend/core/profileLock.test.ts`: profile lock
