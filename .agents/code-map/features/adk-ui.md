---
id: adk-ui
title: Local addon page
summary: Browser page started by kassis-addon ui for one addon project; it calls the command library and does not reimplement it
kind: core
group: ui
aliases: [adk-ui, @kassis/adk-ui, local page, addon page, kassis-addon ui, UI]
touches: [packages, ui, docs, tests]
related: [addon-cli, addon-template, plans]
owns:
  - packages/adk-ui/**
verified: 2026-12-08
---

# Local addon page

`@kassis/adk-ui` is the local page for one addon. `kassis-addon ui` starts it. The scaffolded addon's own UI is `templates/kassis-addon/src/ui/`, which is a different page.

## Start here

- `packages/adk-ui/src/index.ts`: public entry, `startAdkUi`
- `packages/adk-ui/src/server.ts`: HTTP server and routes
- `packages/adk-ui/src/page.tsx`: page composition
- `packages/adk-ui/src/pageChrome.tsx`: header and chrome
- `packages/adk-ui/src/pageModel.ts`: view model
- `packages/adk-ui/src/types.ts`: host contract the CLI implements
- `packages/addon-cli/src/kit/uiHost.ts`: CLI side that satisfies that contract
- `docs/developer/technical/adk/ui-page.md`: how to open the page. The checkout command is on the maintainer page.

## Where it lives

- Sections: `packages/adk-ui/src/pageSections.tsx`, `pageSteps.tsx`, `pageList.tsx`.
- Actions: `brdActions.ts`, `shipActions.ts`, `addonListActions.ts`. Questions: `questionThread.tsx` and `questionGuard.ts`.
- Browser bundle: `packages/adk-ui/build.mjs` writes `dist/browser/`. Assets: `packages/adk-ui/assets/logo.png`.
- Plan notes: `docs/plans/completed/ADK-ui.md`. Trial record: `docs/plans/first-addon-trial.md`.

## Gotchas

- The page must not grow a second copy of certify, scaffold, or sign. Add the behavior in `packages/addon-cli` and call it from `uiHost.ts`.
- `packages/adk-ui/src/types.ts` is the contract. `uiHost.ts` is the implementation. Change them together.
- `templates/kassis-addon/src/ui/pages/home.tsx` is what a new addon ships. Editing it does not change this page.
- Built files under `dist/` are generated. Edit `src/` and rebuild.

## Tests

- `__tests__/unit/backend/core/adkUiPage.test.ts`: page render and actions
- `__tests__/unit/backend/core/adkBrdOrder.test.ts`: BRD order on the page
