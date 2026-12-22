---
id: client-docs
title: Client ADK docs
summary: Pages an addon author reads, mirrored into the CLI for offline search; maintainers.md stays out of that mirror
kind: cross-cutting
group: docs
aliases: [client docs, quickstart, cli reference, tiers, install, addon anatomy, ai agents, search and changes]
touches: [docs, cli]
related: [addon-cli, maintainer-tools, plans]
owns:
  - docs/developer/**
verified: 2026-12-22
---

# Client ADK docs

`docs/developer/technical/adk/` is the client book. The CLI ships a copy for `search_docs`. Maintainer-only steps stay on `maintainers.md`, which is not copied.

## Start here

- `docs/developer/technical/adk/index.md`: contents
- `docs/developer/technical/adk/quickstart.md`: first addon
- `docs/developer/technical/adk/cli-reference.md`: command list
- `docs/developer/technical/adk/maintainers.md`: this repo only; not mirrored
- `tools/adk/sync-client-docs.mjs`: writes the mirror and `--check` fails on drift
- `packages/addon-cli/src/kit/client-docs/index.md`: mirrored copy
- `packages/addon-cli/src/kit/discovery/docs-index.json`: search index
- `docs/developer/technical/reference/adk-error-codes.md`: KADK codes

## Where it lives

- `docs/developer/technical/adk/search-and-changes.md`: search agent contract (outcome counts, index text, change operations, caller), host duties and the conformance probe
- Client pages: `docs/developer/technical/adk/`. One file per topic (`install.md`, `testing.md`, `signing-and-trust.md`, `publishing.md`, `ui-page.md`, `tiers.md`).
- Mirror: `packages/addon-cli/src/kit/client-docs/`. Same file names, no `maintainers.md`.
- Error codes: `docs/developer/technical/reference/`.

## Gotchas

- After editing a client page, run `node tools/adk/sync-client-docs.mjs`. The gate runs it with `--check`.
- Client pages must not name this repository's paths (`packages/`, `tools/`, `server/`). `npm run ci:adk:client-docs` fails when they do. Put those paths on `maintainers.md`.
- `docs/developer/technical/adk/publishing.md` is the client page. `docs/publishing.md` is a maintainer note and is owned by `plans`.

## Tests

- The gate scripts are the test: `tools/ci/check-adk-client-docs.mjs` and `tools/ci/check-adk-cli-client-docs.mjs`.
