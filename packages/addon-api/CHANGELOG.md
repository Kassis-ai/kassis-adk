# @kassis/addon-api

## 0.3.0

### Minor Changes

- 489b4cd: Add `@kassis/addon-api`, which now owns the protocol, the MCP tool contract, the verification public key, and the publisher trust seed. `@kassis/adk-protocol` and `@kassis/mcp-contract` re-export it and are deprecated for one minor release.
- bcbb525: Move the mandatory contract and coding profiles into @kassis/addon-api, and the command library into @kassis/addon-cli. @kassis/adk-core re-exports the old paths for one minor.
- 6092656: Declare the addon host contract on `@kassis/addon-api/host`, and under the runtime import names `@kassis/host-sdk` and `@kassis/addon-ui`. The host still serves the implementation. `browser-externals.json` stays the import map. Needs Joe's review of this surface.

### Patch Changes

- 9f0172a: Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- ff49130: The kit release signs the addon coding profile with the kit publisher key and promotes version 3 to the default profile. The key is a repository secret. Git keeps the unsigned draft until that key exists.
