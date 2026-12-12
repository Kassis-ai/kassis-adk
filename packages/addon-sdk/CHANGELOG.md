# @kassis/addon-sdk

## 0.4.0

No changes in this release.

## 0.3.0

### Minor Changes

- 8e72bcc: Publish a JavaScript build so an addon can install the SDK from GitHub Packages.
- 58c638c: Add the Tier 1 host contract on @kassis/addon-sdk (principal, serve, risk and LLM parity, jobs.host, and the rest of the CD4–CD6 surface). The fixed group publishes together as 0.2.0. Versions in package.json are already 0.2.0; do not run changeset version again before that publish.

### Patch Changes

- 09fa733: Point each KADK code's docs link at docs/developer/technical/reference/adk-error-codes.md, where the error-code page now lives.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- 7650782: Scaffold and the addon template depend on the four kit packages. The template version is the fixed-group version, and an MCP tool imports @kassis/addon-api/mcp. The air-gap bundle packs those four packages.
