---
id: shipped-skills
title: Skills shipped to addon authors
summary: kassis-skills copied into an addon so an agent can add a route, job, table, event, MCP tool, or UI page
kind: cross-cutting
group: skills
aliases:
  [
    kassis-skills,
    adk-add-route,
    adk-add-job,
    adk-add-table,
    adk-add-event,
    adk-add-mcp-tool,
    adk-add-ui-page,
    adk-identify-feature,
    adk-brd-questions,
  ]
touches: [cli, docs]
related: [addon-cli, addon-template]
owns:
  - kassis-skills/**
verified: 2026-12-08
---

# Skills shipped to addon authors

`kassis-skills/` is copied into an addon project. Skills for people editing this kit live in `.cursor/skills/` and are a different set. See `kit-quality`.

## Start here

- `kassis-skills/adk-identify-feature/SKILL.md`: pick the rung before adding a feature
- `kassis-skills/adk-add-route/SKILL.md`: HTTP route
- `kassis-skills/adk-add-ui-page/SKILL.md`: UI page
- `kassis-skills/adk-brd-questions/SKILL.md`: BRD question order
- `packages/addon-cli/src/kit/engine/agentRules.mjs`: writes the addon agent rules
- `packages/addon-cli/src/kit/engine/uiSkills.mjs`: UI skills that go with a page

## Where it lives

- One folder per skill, each with `SKILL.md`: `adk-add-job`, `adk-add-table`, `adk-add-event`, `adk-add-mcp-tool`.
- The CLI copies them during init and scaffold. The source of truth is this directory.

## Gotchas

- A skill here is instructions for an addon repo. It must not tell the agent to edit `packages/` in this kit.
- Kit agent skills (code map, file size, minimal edits) are under `.cursor/skills/`. Do not put those in `kassis-skills/`.
- Changing a skill changes the next init. Existing addon checkouts keep the copy they already have until they sync.

## Tests

- `__tests__/unit/backend/core/adkInit.test.ts`: init writes the skills
- `__tests__/unit/backend/core/adkScaffoldUiPage.test.ts`: UI skill wiring
