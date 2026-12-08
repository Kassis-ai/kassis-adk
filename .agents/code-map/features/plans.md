---
id: plans
title: Plans and repo notes
summary: Roadmap notes, the docs index, and maintainer publishing notes that are not part of the client book
kind: cross-cutting
group: docs
aliases: [roadmap, plans, ADK-ui plan, publishing notes]
touches: [docs]
related: [client-docs, adk-ui, kit-release]
owns:
  - docs/plans/**
  - docs/README.md
  - docs/publishing.md
  - docs/host-sdk-exports-follow-up.md
verified: 2026-12-08
---

# Plans and repo notes

Notes that are not shipped to addon authors. The client book is `client-docs`.

## Start here

- `docs/README.md`: how the docs tree is organized
- `docs/publishing.md`: maintainer publishing notes outside the client page
- `docs/plans/`: roadmap and feature notes. The first addon trial record is `docs/plans/first-addon-trial.md`.
- `docs/host-sdk-exports-follow-up.md`: follow-up on host SDK exports

## Where it lives

- Roadmap: `docs/plans/`. Finished work does not belong in a client page until `client-docs` is updated.
- Client pages stay under `docs/developer/`.

## Gotchas

- A path with a space in `docs/plans/` is still this card. Cite the folder, not a line number.
- Do not mirror these files into `packages/addon-cli/src/kit/client-docs/`. The sync script only reads `docs/developer/technical/adk/`.

## Tests

- No automated test. A client-facing change belongs in `client-docs` and is checked by the doc gate.
