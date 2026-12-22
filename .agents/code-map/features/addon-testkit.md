---
id: addon-testkit
title: Addon testkit
summary: Assertions that an addon pack is complete and that source stays off the host, plus the host conformance CLI
kind: core
group: testkit
aliases:
  [
    addon-testkit,
    @kassis/addon-testkit,
    conformance,
    kassis-host-conformance,
    evidence pack,
    host conformance,
    isolation probe,
    approvals.register,
    approvals.engine-only,
    contracts probe,
    contract conformance,
    exerciseChangeOperation,
    exerciseChangeBatch,
    exerciseOutcomeCounts,
    exerciseOutsiders,
    outsider test,
    testCaller,
  ]
touches: [packages, tests, docs]
related: [addon-sdk, reference-addon, clean-room]
owns:
  - packages/addon-testkit/**
verified: 2026-12-22
---

# Addon testkit

`@kassis/addon-testkit` proves an addon pack and that addon source does not import the host. The Kassis live lab runs the conformance CLI against a host this repo does not build.

## Start here

- `packages/addon-testkit/src/index.mjs`: `assertEvidencePack` and import checks
- `packages/addon-testkit/src/checkAddonImports.mjs`: source stays off the host (walks the TypeScript syntax tree; tests in `__tests__/unit/backend/contracts/addonSdk/checkAddonImports.test.ts`)
- `packages/addon-testkit/src/conformance/cli.mjs`: `kassis-host-conformance` bin
- `packages/addon-testkit/src/conformance/runHostConformance.mjs`: runs the case list
- `packages/addon-testkit/src/conformance/exportList.mjs`: symbols the host must export
- `packages/addon-testkit/src/conformance/contractSymbols.mjs`: contract name rows; `contractSymbolsAddonSurface.mjs` holds the K0 addon surface rows (some on `/studio`, `/documents`, `/caseWorkspace`)
- `docs/developer/technical/adk/testing.md`: how addon authors run tests

## Where it lives

- Cases: `packages/addon-testkit/src/conformance/`. One folder per surface (`routes/`, `jobs/`, `mcp/`, `permissions/`, `tables/`, `ui-registration/`, `isolation/`, `approvals/`). `approvals/cases.mjs` checks the catalog. `approvals/registration.mjs` checks `describe` and `ctx.principal`.
- `isolation/`: probe manifests and operations sent to `POST /api/v1/adk/conformance/isolation`. The host answers with its guard decision and runs nothing. `*.test-support.mjs` is test code and is left out of `dist/` by `tsconfig.json`.
- `contributions/`: the search agent contract. `probeManifest.mjs` holds the probe manifest and the stored manifest (sealed types that say `copy`), `probes.mjs` and `probesChanges.mjs` the expected KADK code of each probe, sent per feature to `POST /api/v1/adk/conformance/contracts`. `snapshot.mjs` calls the host only for the features its catalog lists in `hostFeatures`. `cases.mjs` passes an unlisted feature untested. `exercise.mjs`, `exerciseChanges.mjs` and `exerciseShared.mjs` are the offline side for addon authors (`exerciseOutcomeCounts`, `exerciseChangeOperation`, `exerciseChangeBatch`, `exerciseViewerAnalytics`, `indexRecordTextIssues`, `testCaller`), exported from `index.mjs`. `exerciseBatchApply.mjs` is the writing part of `exerciseChangeBatch` (`apply: true` with `snapshot` and `shows`: moved version, outsider, real apply, second apply). `outsiders.mjs` (`exerciseOutsiders`) runs each handler of each declared record type as two outsiders (no permission; the view permission without the record) and as an insider. `outsiderAnswers.mjs` reads the whole answer and tells a bare refusal from one that carries data.
- Lab publisher key: `packages/addon-testkit/fixtures/lab-publisher.pub`. The release writes the signed lab addon into `dist/fixtures/`.
- Docs: `docs/developer/technical/adk/maintainers.md` for the live lab.

## Gotchas

- This repo does not start Postgres and does not build the dev host image. A missing image prints `blocked` and exits 0. See `clean-room`.
- The lab public key must not be added to `packages/addon-api/trust/publisher-trust.json`.
- The fake host in `hostConformance.test.mjs` serves each browser-externals module its own runtime names, so rows on a subpath pass there. A real host fails them until it serves them.
- `index.d.ts` beside `package.json` is written by hand and is what the API report reads. It re-exports `types/*.d.ts` (`recorded`, `facades`, `context`, `contributions`), each under 300 lines. A new export of `src/index.mjs` needs its type in one of them. The published types are generated into `dist/` and do not use these files.
- Test files under `src/` use the vitest globals. An `import` from `vitest` there fails the package boundary check.
- The fake host in `contributions/fakeHostAnswers.test-support.mjs` has one flag per way a host gets the contract wrong. A new probe needs a flag that makes it fail, or it proves nothing.
- A new optional host duty gets a feature id in the SDK `HOST_FEATURE_IDS` and probes in `contributions/probes.mjs`. Never test it on a host that does not list it, and always give it a probe the host must allow, so a host that refuses everything fails.
- Do not decide in the Kassis host whether a change affects addons. Add the contract here or in `addon-api`, and let this suite judge the host.

## Tests

- `packages/addon-testkit/src/conformance/hostConformance.test.mjs`
- `packages/addon-testkit/src/conformance/isolation/isolationCases.test.mjs`
- `packages/addon-testkit/src/conformance/contributions/contractCases.test.mjs`
- `packages/addon-testkit/src/conformance/contributions/contractCasesReview.test.mjs`
- `packages/addon-testkit/src/conformance/contributions/exercise.test.mjs`
- `packages/addon-testkit/src/conformance/contributions/exerciseChanges.test.mjs`
- `packages/addon-testkit/src/conformance/contributions/outsiders.test.mjs`
- `packages/addon-testkit/src/conformance/contributions/testContext.test.mjs`
- `__tests__/unit/backend/core/adkTestingExport.test.ts`
