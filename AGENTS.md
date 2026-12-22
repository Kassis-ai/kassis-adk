# AGENTS.md

Rules for agents working in kassis-adk.

- Addon-facing change? It starts in this kit. Add the contract where it lives: the
  server-side contract (context, extension points, manifest, KADK codes) in
  `@kassis/addon-sdk`, and protocol, MCP and the manifest surface in `@kassis/addon-api`.
  Kassis implements that contract in the host.
  Do not decide in Kassis whether a change affects addons; the conformance suite does
  (`kassis-host-conformance` in `@kassis/addon-testkit`).
- The kit never imports Kassis host code. `npm run ci:packages:addon-sdk-boundary` fails on
  any import outside a kit package.
- Keep files under 300 lines (Code Complete: one reason to change, readable in one go).
  Split into focused modules instead of growing a file. `npm run ci:size:files` fails when a
  file over that limit is new or has grown. Existing large files are listed in
  `tools/ci/file-size-baseline.json`. After a split, run `npm run ci:size:files:update`.
- Before a wide search, grep `.agents/code-map/INDEX.md` and read the matching card. If the
  card is wrong or missing, update it in the same change, then `npm run code-map:build` and
  `npm run ci:code-map`. Never edit `INDEX.md` or `layers/` by hand.
- Agent skills live in `.cursor/skills/`. The same files must be copied to `.agents/skills/`
  and `.github/skills/`. `npm run ci:skills:copies` fails when they differ.
- The publisher trust seed (`packages/addon-api/trust/publisher-trust.json`) and the
  verification key (`packages/addon-api/keys/addon_verification_public.key`) belong to
  the kit. There is no host copy to keep in sync. Do not edit those bytes.
- Never commit a private key, token or `.env` file.
- Client docs live in `docs/developer/technical/adk`. After editing one, run
  `node tools/adk/sync-client-docs.mjs` so the CLI copy matches.
- `npm run hooks:install` once per clone. The commit hook runs the file-size ratchet, the
  code-map check, the skill-copy check, and `npm run lint`. The push hook runs `npm run gate:local`
  (those checks, the kit boundary, the client-doc mirror, and lockfile platforms).
- Before a push, run `npm run gate`. That builds, checks API reports, and runs the tests.
  CI runs the same command. The push hook does not.
- Versions move as one changesets fixed group. Add a changeset for every public change.
  Release is `.github/workflows/release.yml`. A push to `main` publishes the `next`
  dist-tag and does not move `latest`. Merging the Version Packages pull request
  publishes `latest`. The steps are in `docs/developer/technical/adk/maintainers.md`.
