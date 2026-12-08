# Code map

A map from "what I want to change" to "where the code lives", for coding agents and people, so nobody has to search the whole repo. It is for this kit. It is not a client doc, and it is not mirrored into the CLI.

## Use it

1. Grep the index for a keyword or an old name: `grep -i "trust" .agents/code-map/INDEX.md`.
2. Read the matching card in `features/` (at most 3). Open the "Start here" files first. Follow `parent` or `related` only if the task crosses into them.
3. Confirm with one grep before editing.
4. **During the task:** if the index missed a keyword, the card sent you to the wrong place, or you had to search widely to find the right file, update the owning card in the same change (aliases, "Start here", "Where it lives", gotchas), set `verified` to today, and run `npm run code-map:build`.
5. Before finishing, run `npm run code-map:which -- <files you changed>`. Each card it names may need an update (new file, moved file, new gotcha).
6. No hit in `INDEX.md`: search normally, then add or extend a card from `_template.md` before finishing.

Other entry points: `layers/<layer>.md` lists every feature that touches a layer. `npm run code-map:which -- --stale` lists cards whose code changed after their `verified` date.

## Layout

```
.agents/code-map/
  README.md              this file
  INDEX.md               generated: one line per card
  layers.json            hand-edited: layer names, roots, and the folders counted for coverage
  layers/<layer>.md      generated: features per layer
  coverage-baseline.json feature folders not yet fully owned by cards (shrinks only)
  _template.md           copy for a new card
  PILOT.md               prompts for checking the map
  features/<id>.md       one card per feature, flat, file name = id
```

Cards are flat. Grouping is the `group` field and layers are the `touches` field.

## Card format

Frontmatter (all required except `aliases`, `related`, `facet`, `parent`):

- `id`: kebab-case, equals the file name, never changes. Renamed feature: keep the id, add the old name to `aliases`.
- `summary`: one line, under 160 characters. It is what the index shows.
- `kind`: `core`, `addon` or `cross-cutting`. `group`: free text that groups cards in the index.
- `aliases`: every word an agent might search for, including old names.
- `touches`: layers from `layers.json`.
- `owns`: globs for the files this card is responsible for. A pattern also covers everything below it. A pattern starting with `!` excludes files.
- `verified`: the date you last checked the card against the code.

Body sections, in this order: `## Start here` (required, at most 8 files), `## Where it lives` (required), `## Flow` (optional), `## Gotchas` (required), `## Tests` (required).

Writing rules (the check enforces the first three):

- Lists only, no tables.
- Real repo paths in backticks, globs allowed. No line numbers, no braces. Bare file names (`runCommand.ts`) are fine when the folder is already named nearby.
- Under 150 lines and 8 KB.
- "Gotchas" holds what grep cannot tell you: shims, generated files, files that must change together.

## Ownership

- Every file has at most one card.
- A folder directly under `packages/`, `tools/`, `templates/` or `kassis-skills/` counts as mapped only when cards own every file in it. Once mapped, a new file there with no owner fails the check.

## What the check blocks

`npm run ci:code-map` runs in the commit hook, the local gate, and `npm run gate`. It fails when:

- a card misses a field or section, passes 150 lines or 8 KB, or contains a table
- a path or `owns` pattern matches no file, a path has a line number or braces, or a bare file name exists nowhere
- a file is owned by two cards
- an id or alias is duplicated, or `related` or `parent` points to no card
- `INDEX.md` or `layers/` is out of date (run `npm run code-map:build`)
- a feature folder outside the baseline has files no card owns

After cards cover a baselined folder, run `npm run code-map:build -- --write-baseline`. Never add a folder to the baseline to get past the check.
