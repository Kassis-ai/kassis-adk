---
id: kit-quality
title: Kit quality gate
summary: File-size ratchet, code map, skill copies, lint, kit boundary, and the commit and push hooks
kind: cross-cutting
group: quality
aliases:
  [
    gate,
    local gate,
    pre-commit,
    pre-push,
    githooks,
    file size,
    lint,
    code map,
    300 lines,
    hooks,
  ]
touches: [packages, tests, release]
related: [client-docs, kit-release, clean-room]
owns:
  - tools/ci/**
  - tools/code-map/**
  - .githooks/**
  - .github/workflows/ci.yml
  - .github/actions/**
  - .github/dependabot.yml
  - .cursor/rules/**
  - .cursor/skills/**
  - .agents/skills/**
  - .github/skills/**
  - .agents/code-map/**
  - AGENTS.md
  - CLAUDE.md
  - scripts/check-package-publishing.mjs
  - .oxlintrc.json
verified: 2026-12-12
---

# Kit quality gate

Checks that keep a change small and the map honest. `npm run gate` is the full gate CI runs. `npm run gate:local` is the fast set the push hook runs.

## Start here

- `tools/ci/run-kit-gate.mjs`: full gate (build, API reports, tests)
- `tools/ci/run-local-gate.mjs`: fast checks, no build and no tests
- `tools/ci/check-file-size.mjs`: 300-line ratchet
- `tools/ci/check-code-map.mjs`: card, index, and coverage check
- `tools/ci/check-addon-sdk-boundary.mjs`: kit packages import only themselves
- `tools/ci/check-skill-copies.mjs`: three skill trees stay identical
- `.githooks/pre-commit`: file size, code map, skill copies, and lint
- `.github/workflows/ci.yml`: runs `npm run gate`

## Where it lives

- Hooks: `.githooks/pre-commit` and `.githooks/pre-push`. Install with `npm run hooks:install`.
- Baseline: `tools/ci/file-size-baseline.json`. Exemptions: `tools/ci/file-size-exemptions.json`.
- Code map sources: `.agents/code-map/`. Generator: `tools/code-map/build.mjs`.
- Agent skills, three identical trees: `.cursor/skills/`, `.agents/skills/`, `.github/skills/`.
- Rules: `.cursor/rules/`. `AGENTS.md` is the short contract. `CLAUDE.md` points at it.
- Node setup for CI: `.github/actions/setup-kassis-node/`.

## Gotchas

- The push hook does not replace `npm run gate`. CI still builds and runs Vitest.
- A file already over 300 lines is in the baseline. Growing it fails. After a split, run `npm run ci:size:files:update` so the baseline shrinks.
- Never edit `.agents/code-map/INDEX.md` or `.agents/code-map/layers/`. Run `npm run code-map:build`.
- Edit a skill in `.cursor/skills/` and copy it to the other two trees. `npm run ci:skills:copies` fails when they differ.
- `scripts/check-package-publishing.mjs` packs every public package. It is on the full gate, not the push hook.
- On Windows (`core.autocrlf`) reports have CRLF and the base branch LF; `classifyApiDiff` ignores line endings. The pack check runs `tar` with relative paths because Git's GNU tar reads `C:` as a host.

## Tests

- `__tests__/unit/ci/checkFileSize.test.js`: ratchet rules
- The code-map check is `npm run ci:code-map`. It is the test for the cards.
