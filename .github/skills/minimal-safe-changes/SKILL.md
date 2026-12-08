---
name: minimal-safe-changes
description: >-
  Keep edits in kassis-adk limited to the requested change. Use when fixing a bug, extending a
  command, or refactoring the kit. Stops drive-by rewrites, a second copy of a command in the
  local page, and edits to shims in tools/adk.
---

# Minimal safe changes

Change only what the task needs. A second implementation next to a working one will drift.

## Hard rules

1. Only change what was asked. No drive-by renames, layout tweaks, or cleanup of adjacent files. If an extra change looks useful, ask first.
2. Do not refactor code the task does not need. Fix the defect. Leave the surrounding style as it is.
3. Extend the current path. Do not add a parallel command, a second validator, or a second page action that repeats `packages/addon-cli`.
4. `tools/adk/*.mjs` that re-exports a package is a shim. Edit the package.
5. The local page calls the command library through `uiHost.ts`. Do not reimplement certify, scaffold, or sign inside `packages/adk-ui`.
6. Do not edit `packages/addon-api/trust/publisher-trust.json` or `packages/addon-api/keys/addon_verification_public.key`.
7. A public package change needs a changeset. A gate, map, or skill change does not.
8. A client page edit under `docs/developer/technical/adk/` needs `node tools/adk/sync-client-docs.mjs`. Maintainer steps go on `maintainers.md`, which is not mirrored.
9. Keep a changed production file at or under 300 lines, or split it. Do not raise the file-size baseline to make a new large file pass.

## Before editing

1. Read the code-map card for the area (`npm run code-map:which -- <file>`).
2. List the minimum files that must change. Do not open other files to edit them.
3. Ask whether an existing command, facade, or doc page already covers the need.

## After the change

- Tests that cover the behavior you changed.
- `npm run ci:size:files` and `npm run ci:code-map` on the way out.
- `npm run gate` before a push.
