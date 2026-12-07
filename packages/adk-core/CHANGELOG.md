# @kassis/adk-core

## 0.3.0

### Minor Changes

- 58c638c: Add the Tier 1 host contract on @kassis/addon-sdk (principal, serve, risk and LLM parity, jobs.host, and the rest of the CD4–CD6 surface). The fixed group publishes together as 0.2.0. Versions in package.json are already 0.2.0; do not run changeset version again before that publish.
- bcbb525: Move the mandatory contract and coding profiles into @kassis/addon-api, and the command library into @kassis/addon-cli. @kassis/adk-core re-exports the old paths for one minor.

### Patch Changes

- 9f0172a: Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- Updated dependencies [489b4cd]
- Updated dependencies [8e72bcc]
- Updated dependencies [58c638c]
- Updated dependencies [30da756]
- Updated dependencies [7743e3a]
- Updated dependencies [bcbb525]
- Updated dependencies [6092656]
- Updated dependencies [d363da4]
- Updated dependencies [9f0172a]
- Updated dependencies [e4cb317]
- Updated dependencies [377dac2]
- Updated dependencies [2596449]
- Updated dependencies [b291da3]
- Updated dependencies [ff49130]
- Updated dependencies [7650782]
  - @kassis/addon-api@0.3.0
  - @kassis/addon-cli@0.3.0
