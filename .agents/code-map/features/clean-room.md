---
id: clean-room
title: Clean room
summary: Packs the public tarballs into an empty folder and runs init, build, test, check, conformance, and package
kind: cross-cutting
group: release
aliases: [clean room, adk-clean-room, reference build, devhost, live lab]
touches: [tests, release, docs]
related: [kit-release, reference-addon, addon-testkit]
owns:
  - scripts/adk-clean-room.mjs
  - scripts/adk-clean-room-contract.mjs
  - scripts/adk-clean-room-journey.mjs
  - scripts/adk-clean-room-devhost.mjs
  - scripts/adk-clean-room-scaffold.mjs
  - scripts/adk-reference-build.mjs
  - .github/workflows/adk-clean-room.yml
  - .github/workflows/adk-reference-build.yml
verified: 2026-12-08
---

# Clean room

`node scripts/adk-clean-room.mjs` packs the four public packages, installs those tarballs in an empty folder, and runs the addon lifecycle there. It does not use this checkout's `node_modules`.

## Start here

- `scripts/adk-clean-room.mjs`: entry
- `scripts/adk-clean-room-scaffold.mjs`: init and every scaffold kind
- `scripts/adk-clean-room-journey.mjs`: build, test, check, conformance, package
- `scripts/adk-clean-room-devhost.mjs`: optional dev host health check
- `scripts/adk-clean-room-contract.mjs`: shared pack list
- `scripts/adk-reference-build.mjs`: certifies `acme-swift-approval` from the tarballs
- `.github/workflows/adk-clean-room.yml`: push, pull request, and weekly run
- `docs/developer/technical/adk/maintainers.md`: when the dev host image is missing

## Where it lives

- Scripts: `scripts/adk-clean-room*.mjs` and `scripts/adk-reference-build.mjs`.
- Workflows: `.github/workflows/adk-clean-room.yml` and `.github/workflows/adk-reference-build.yml`.

## Gotchas

- The script does not deploy and does not approve a request.
- Until `ghcr.io/kassis-ai/kassis-devhost:latest` exists, the dev host step prints `blocked` and exits 0.
- `--airgap` only runs when the bundle directory is already populated. The bundle is written by `tools/adk/airgap-bundle.mjs`.
- Publish-config packing is `scripts/check-package-publishing.mjs`, owned by `kit-quality`, not this card.

## Tests

- `__tests__/unit/backend/core/adkCleanRoomScaffoldKinds.test.ts`
- `__tests__/unit/backend/ops/devhostJourney.test.ts`
- `__tests__/unit/backend/core/adkDistribution.test.ts`
