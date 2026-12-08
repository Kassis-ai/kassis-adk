---
id: addon-template
title: Addon template
summary: templates/kassis-addon, the tree kassis-addon init and scaffold copy into a new addon
kind: addon
group: template
aliases: [template, kassis-addon init, scaffold template, starter]
touches: [cli, docs]
related: [addon-cli, adk-ui]
owns:
  - templates/kassis-addon/**
verified: 2026-12-08
---

# Addon template

`templates/kassis-addon` is the starter `kassis-addon init` copies. It is not a sample of the local ADK page.

## Start here

- `templates/kassis-addon/manifest.json`: starter manifest
- `templates/kassis-addon/src/server/index.ts`: server entry
- `templates/kassis-addon/src/ui/pages/home.tsx`: starter UI page
- `templates/kassis-addon/src/ui/index.ts`: UI entry
- `packages/addon-cli/src/kit/engine/scaffold.mjs`: the copy
- `templates/kassis-addon/package.json`: dependencies the release pins

## Where it lives

- UI locales: `templates/kassis-addon/src/ui/locales/`.
- Events: `templates/kassis-addon/events/`.
- Certify workflow copied into new addons: `templates/kassis-addon/.github/workflows/certify.yml`.
- Vite: `templates/kassis-addon/vite.config.mjs`.

## Gotchas

- Behavior of the CLI belongs in `packages/addon-cli`. This folder is what a new addon receives.
- `packages/adk-ui` is the maintainer's local page. Editing `home.tsx` here changes the next addon, not that page.
- The release rewrites the kit version in this `package.json` at pack time (`tools/release/pinTemplateKitVersion.mjs`). Do not hard-code a published version by hand.
- Prepack copies this directory into the CLI tarball. That copy is gitignored, so it is not a second source.

## Tests

- `__tests__/unit/backend/core/adkInit.test.ts`
- `__tests__/unit/backend/core/adkTemplateRequirements.test.ts`
- `__tests__/unit/backend/core/adkScaffoldUiPage.test.ts`
