---
id: kit-tests
title: Kit unit tests
summary: Vitest suite under __tests__/unit for the CLI, contract, release, and the local page
kind: cross-cutting
group: tests
aliases: [vitest, unit tests, npm test]
touches: [tests, packages]
related: [addon-cli, addon-sdk, reference-addon, kit-quality]
owns:
  - __tests__/unit/**
  - vitest.config.mjs
verified: 2026-12-16
---

# Kit unit tests

`npm test` runs Vitest. The config excludes `__tests__/fixtures/**`, so the reference addon is not executed as part of this suite.

## Start here

- `vitest.config.mjs`: include and exclude globs
- `__tests__/unit/backend/core/`: CLI, scaffold, signing, page
- `__tests__/unit/backend/contracts/addonSdk/`: SDK contract tests
- `__tests__/unit/backend/ops/`: release and pack tests
- `__tests__/unit/ci/checkFileSize.test.js`: file-size ratchet

## Where it lives

- Core: `__tests__/unit/backend/core/`.
- Contracts: `__tests__/unit/backend/contracts/`.
- Ops: `__tests__/unit/backend/ops/`.
- CI helpers: `__tests__/unit/ci/`.

## Gotchas

- A test file is not counted by the 300-line ratchet. Production files under `packages/`, `tools/`, `scripts/`, and `templates/` are.
- Fixture code under `__tests__/fixtures/` belongs to `reference-addon`. Do not add kit unit tests there.
- `npm run gate` runs this suite after the build. The push hook does not.
- `core/hostRuntimeTypes.test.ts` symlinks `@kassis/addon-api` into a temp addon. On Windows without Developer Mode it fails with EPERM; CI on Linux runs it. Do not switch it to a junction: `fs.rmSync` on the temp folder could follow it into the repo.

## Tests

- This card owns the suite. `npm test` is the run.
