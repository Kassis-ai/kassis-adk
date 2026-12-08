---
name: code-map
description: >-
  Find where kit code lives before searching the repo. Use at the start of any task that changes,
  reviews, or explains kassis-adk: addon-api, addon-sdk, addon-cli, kassis-addon, adk-ui, the local
  page, addon-testkit, conformance, scaffold, certify, BRD, publisher trust, content hash, client docs,
  the template, release, changesets, or the code map itself. Also before finishing, to update the cards
  for the files you touched.
---

# Code map

Cards in `.agents/code-map/features/` say where each part of this kit lives. Use them before a wide search.

## Before editing

1. `grep -i "<user's words>" .agents/code-map/INDEX.md`. Try an old package name if the first word misses.
   No hit: `npm run code-map:which -- <a file you know>`.
2. Read the matching card(s), at most 3. Open the "Start here" files first.
3. Follow `parent` or `related` cards only when the task crosses into them.
4. Run one grep to confirm the card still matches the code.

## While you work

Update the map in the same task when any of these happen:

- `INDEX.md` has no hit for the user's words, but you found the code elsewhere.
- The card's "Start here" or "Where it lives" did not name the file you edited.
- The card is missing an alias, a start-here entry, or a gotcha that would have saved a wide search.

Add aliases, paths, and gotchas on the owning card. Set `verified` to today. Run `npm run code-map:build` before you finish.

## Before finishing

1. `npm run code-map:which -- <each file you added, moved, or changed>`.
2. If a card's paths or gotchas changed, update it and set `verified` to today.
3. A new file in a mapped folder needs an owner. A new package or tool folder needs a card (copy `.agents/code-map/_template.md`).
4. `npm run code-map:build`, then `npm run ci:code-map`.

## Rules

- `tools/adk/` files that only re-export a package are shims. Edit `packages/addon-cli` or `packages/addon-api`.
- Search with `git grep`, not a recursive grep that walks `node_modules`.
- Never edit `.agents/code-map/INDEX.md` or `.agents/code-map/layers/`. They are generated.
- Lists only in cards, no tables. Paths only, no line numbers. One card per file.
- Full rules: `.agents/code-map/README.md`.
