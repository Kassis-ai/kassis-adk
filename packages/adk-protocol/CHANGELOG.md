# @kassis/adk-protocol

## 0.6.0

### Patch Changes

- Updated dependencies [32b8f37]
- Updated dependencies [05f5880]
- Updated dependencies [237edca]
  - @kassis/addon-api@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [346de9a]
- Updated dependencies [a2e4e40]
- Updated dependencies [03bcf88]
- Updated dependencies [ce1f75c]
- Updated dependencies [550c1f5]
  - @kassis/addon-api@0.5.0

## 0.4.0

### Patch Changes

- 1ffef34: Add the local ADK page so an end user can order BRDs, plug in an agent, accept a plan, and ship from the page. Scanned PDFs are read from the page image. Settings hold the addons folder and the agent, each new addon is its own folder, and a saved addon can be reopened or unpublished. A new addon route includes a screen component so the host can render it.
- Updated dependencies [1ffef34]
- Updated dependencies [473ea47]
- Updated dependencies [473ea47]
  - @kassis/addon-api@0.4.0

## 0.3.0

### Minor Changes

- 489b4cd: Add `@kassis/addon-api`, which now owns the protocol, the MCP tool contract, the verification public key, and the publisher trust seed. `@kassis/adk-protocol` and `@kassis/mcp-contract` re-export it and are deprecated for one minor release.
- 58c638c: Add the Tier 1 host contract on @kassis/addon-sdk (principal, serve, risk and LLM parity, jobs.host, and the rest of the CD4–CD6 surface). The fixed group publishes together as 0.2.0. Versions in package.json are already 0.2.0; do not run changeset version again before that publish.

### Patch Changes

- 9f0172a: Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- Updated dependencies [489b4cd]
- Updated dependencies [bcbb525]
- Updated dependencies [6092656]
- Updated dependencies [9f0172a]
- Updated dependencies [e4cb317]
- Updated dependencies [ff49130]
  - @kassis/addon-api@0.3.0
