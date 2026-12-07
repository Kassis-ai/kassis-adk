# AGENTS.md

Rules for agents working in kassis-adk.

- Addon-facing change? It starts in this kit. Add the contract in `@kassis/addon-api`
  (protocol, MCP, and the host interfaces). Kassis implements that contract in the host.
  Do not decide in Kassis whether a change affects addons; the conformance suite does
  (`kassis-host-conformance` in `@kassis/addon-testkit`).
- The kit never imports Kassis host code. `npm run ci:packages:addon-sdk-boundary` fails on
  any import outside a kit package.
- Keep files under 300 lines (Code Complete: one reason to change, readable in one go).
  Split into focused modules instead of growing a file.
- The publisher trust seed (`packages/addon-api/trust/publisher-trust.json`) and the
  verification key (`packages/addon-api/keys/addon_verification_public.key`) belong to
  the kit. There is no host copy to keep in sync. Do not edit those bytes.
- Never commit a private key, token or `.env` file.
- Client docs live in `docs/developer/technical/adk`. After editing one, run
  `node tools/adk/sync-client-docs.mjs` so the CLI copy matches.
- Before a push, run `npm run gate`.
- Versions move as one changesets fixed group. Add a changeset for every public change.
  Release is `.github/workflows/release.yml`. A push to `main` publishes the `next`
  dist-tag and does not move `latest`. Merging the Version Packages pull request
  publishes `latest`. The steps are in `docs/developer/technical/adk/maintainers.md`.
