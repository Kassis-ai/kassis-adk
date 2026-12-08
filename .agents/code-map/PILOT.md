# Pilot prompts

Three tasks to test whether the map gets an agent to the right files. Give an agent the prompt as written. Do not mention the code map or any path.

## 1. Publisher trust

> The install should refuse a publisher that is not in the trust seed. Where is that seed, and where is the check that reads it?

Expected (card: `addon-api`):

- `packages/addon-api/trust/publisher-trust.json`
- `packages/addon-api/src/protocol/publisherTrust.mjs`
- Nothing under `tools/adk/` should be edited. Those files re-export the package.

## 2. A sentence on the client quickstart

> Add one sentence to the client quickstart about `kassis-addon doctor`.

Expected (card: `client-docs`):

- `docs/developer/technical/adk/quickstart.md`
- then `node tools/adk/sync-client-docs.mjs` so `packages/addon-cli/src/kit/client-docs/quickstart.md` matches
- `docs/developer/technical/adk/maintainers.md` is the wrong page. It is not mirrored.

## 3. The local addon page

> The local page should show the addon id in the header.

Expected (card: `adk-ui`):

- `packages/adk-ui/src/page.tsx` or `packages/adk-ui/src/pageChrome.tsx`
- `packages/addon-cli/src/kit/uiHost.ts` only if the page needs a fact the host does not pass yet
- `templates/kassis-addon/src/ui/pages/home.tsx` is the scaffolded addon's page, not this one
