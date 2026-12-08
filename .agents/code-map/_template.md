---
id: my-feature
title: Human title
summary: One line under 160 characters, using the words a person would search for
kind: core
group: kit
aliases: [old name, other name]
touches: [packages, tests]
related: []
owns:
  - packages/my-feature/**
verified: 2026-12-08
---

# Human title

Two or three lines: what it is, and where people get lost (another package with a similar name, a wrapper that is not the source).

## Start here

- `packages/my-feature/src/index.ts`: role in a few words (at most 8 files)

## Where it lives

- Package: `packages/my-feature/`. One short note.
- Docs: `docs/developer/technical/adk/`.
- Tests: `__tests__/unit/backend/`.

## Flow

Trigger → file → file → result.

## Gotchas

- Files that must change together, shims, generated files, ordering.

## Tests

- `__tests__/unit/backend/`: which files, and what they cover.
