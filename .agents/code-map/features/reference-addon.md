---
id: reference-addon
title: Reference addon
summary: acme-swift-approval fixture used to prove pack, certify, and the lab signature outside a real addon checkout
kind: addon
group: tests
aliases: [acme-swift-approval, acme, reference addon, lab fixture, BRD-ADK-001]
touches: [tests, release]
related: [addon-testkit, clean-room, kit-release]
owns:
  - __tests__/fixtures/**
verified: 2026-12-18
---

# Reference addon

`__tests__/fixtures/acme-swift-approval` is the BRD-ADK-001 Mode A addon (publisher `acme`, tier 2). It is a fixture, not a package in the fixed group.

## Start here

- `__tests__/fixtures/acme-swift-approval/manifest.json`: id, publisher, tier
- `scripts/adk-reference-build.mjs`: packs the kit and certifies this fixture twice
- `__tests__/fixtures/acme-swift-approval/src/server/index.ts`: server entry of the fixture
- `__tests__/fixtures/acme-swift-approval/src/ui/index.ts`: UI entry of the fixture
- `tools/release/signLabFixture.mjs`: signs a lab copy during release

## Where it lives

- Server: `__tests__/fixtures/acme-swift-approval/src/server/`.
- UI: `__tests__/fixtures/acme-swift-approval/src/ui/`.
- Fixture tests: `__tests__/fixtures/acme-swift-approval/test/`. Vitest does not collect them.
- Its own certify workflow: `__tests__/fixtures/acme-swift-approval/.github/workflows/certify.yml`.

## Gotchas

- Host packages `@kassis/host-sdk`, `@kassis/addon-ui`, and `@kassis/agent-kit` are not in this repo. The reference build packs a resolve stub for each.
- The lab private key stays in `~/.kassis/keys` or `KIT_LAB_FIXTURE_PRIVATE_KEY`. Do not commit it.
- Editing the fixture does not change `templates/kassis-addon`. New addons copy the template.
- `GET /release-policy` returns the registered subject type. `onApproved`, `onRejected`, and the registered applier read `ctx.principal`. The fixture does not call a cutover gate.

## Tests

- `__tests__/unit/backend/core/adkReferenceAddon.test.ts`: fixture id, publisher, and tier
- `__tests__/unit/backend/core/acmeSwiftApprovalHooks.test.ts`: outcome hooks record `ctx.principal`
- `__tests__/unit/backend/ops/labFixture.test.js`: lab signature
