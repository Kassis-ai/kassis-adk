---
name: kit-quality
description: >-
  Run the kassis-adk cleanliness checks before finishing a change. Use when editing this repo,
  before a commit, or when the user asks for the gate, the file-size ratchet, the code map,
  skill copies, lint, or the git hooks.
---

# Kit quality

This repo checks cleanliness before commit and a wider set before push. The full build and test suite is still `npm run gate`.

## Before finishing a change

1. `npm run lint`.
2. `npm run ci:size:files`. A file over 300 lines that is new or has grown must be split. After a split, run `npm run ci:size:files:update` so the baseline shrinks.
3. `npm run code-map:which -- <changed files>`. Update the cards, then `npm run code-map:build` and `npm run ci:code-map`.
4. If you edited a skill under `.cursor/skills/`, copy that file to `.agents/skills/` and `.github/skills/` so the three trees match. `npm run ci:skills:copies`.
5. If you edited a page under `docs/developer/technical/adk/` other than `maintainers.md`, run `node tools/adk/sync-client-docs.mjs`.

## Hooks

`npm run hooks:install` once per clone. The commit hook runs the file-size ratchet, the code-map check, skill copies, and lint. The push hook runs `npm run gate:local`.

## What the local gate covers

File size, code map, skill copies, lint, the kit import boundary, the client-doc mirror, and lockfile platform packages.

`npm run gate` also builds every package, checks API reports, packs for publish config, and runs Vitest. Run it before a push. CI runs that same command.
