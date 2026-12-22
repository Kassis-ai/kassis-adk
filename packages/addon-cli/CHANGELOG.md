# @kassis/addon-cli

## 0.5.0

### Patch Changes

- a981b28: The CLI reference now says that `kassis-addon test` runs `npm install` when `node_modules` is missing, then runs `node --experimental-strip-types --test`. It also notes that `certify` runs `test` after `build`, so the first `certify` on a fresh addon records a failed build.
- 0976b00: Let pending command output finish writing so scripts receive complete JSON on failure.
- 9bc8a56: Document the public tier 2 preview, the supported local features and the separate private Kassis lab for conformance.
- Updated dependencies [346de9a]
- Updated dependencies [6d688a5]
- Updated dependencies [539046f]
- Updated dependencies [a2e4e40]
- Updated dependencies [03bcf88]
- Updated dependencies [41ed084]
- Updated dependencies [ce1f75c]
- Updated dependencies [550c1f5]
  - @kassis/addon-sdk@0.5.0
  - @kassis/addon-api@0.5.0
  - @kassis/addon-testkit@0.5.0
  - @kassis/adk-protocol@0.5.0
  - @kassis/adk-ui@0.5.0

## 0.4.0

### Patch Changes

- 1ffef34: Add the local ADK page so an end user can order BRDs, plug in an agent, accept a plan, and ship from the page. Scanned PDFs are read from the page image. Settings hold the addons folder and the agent, each new addon is its own folder, and a saved addon can be reopened or unpublished. A new addon route includes a screen component so the host can render it.
- Updated dependencies [1ffef34]
- Updated dependencies [473ea47]
- Updated dependencies [473ea47]
  - @kassis/addon-api@0.4.0
  - @kassis/adk-protocol@0.4.0
  - @kassis/adk-ui@0.4.0
  - @kassis/addon-testkit@0.4.0
  - @kassis/addon-sdk@0.4.0

## 0.3.0

### Minor Changes

- 8e72bcc: Publish the CLI package with a JavaScript entry that does not launch the command.
- 58c638c: Add the Tier 1 host contract on @kassis/addon-sdk (principal, serve, risk and LLM parity, jobs.host, and the rest of the CD4–CD6 surface). The fixed group publishes together as 0.2.0. Versions in package.json are already 0.2.0; do not run changeset version again before that publish.
- bcbb525: Move the mandatory contract and coding profiles into @kassis/addon-api, and the command library into @kassis/addon-cli. @kassis/adk-core re-exports the old paths for one minor.

### Patch Changes

- 30da756: The published `./cli/kassis-addon` and `./cli/kassis-adk-mcp` entries include a types condition. They are command scripts. The release type check no longer fails them for having no types.
- 7743e3a: The install guide now records the SHA-256 of the current Kassis release public key.
- d363da4: Rung 2 and 3 scaffolds include `src/ui/host-modules.d.ts`, so `import … from '@kassis/host-sdk'` typechecks against the host contract in `@kassis/addon-api`. The host still serves that module at runtime.
- 9f0172a: Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
- e4cb317: Ship a proprietary licence in every package. A Kassis customer may use the kit to build, test, and deploy addons for their own Kassis deployment.
- 377dac2: Document the four kit packages, the publisher trust seed in @kassis/addon-api, release.yml, the next channel, and the API report gate.
- 2596449: A next-channel kit version is written into scaffold dependencies as an exact version. A caret range on `0.2.0-next-<sha>` also matches the stable `0.2.0` release, so `npm install` would skip the snapshot.
- b291da3: Add `npm run publish:packages` maintainer workflow documented in `docs/publishing.md`.
- 7650782: Scaffold and the addon template depend on the four kit packages. The template version is the fixed-group version, and an MCP tool imports @kassis/addon-api/mcp. The air-gap bundle packs those four packages.
- Updated dependencies [489b4cd]
- Updated dependencies [8e72bcc]
- Updated dependencies [8e72bcc]
- Updated dependencies [58c638c]
- Updated dependencies [0d87070]
- Updated dependencies [bcbb525]
- Updated dependencies [455dfba]
- Updated dependencies [6092656]
- Updated dependencies [83f01f1]
- Updated dependencies [09fa733]
- Updated dependencies [9f0172a]
- Updated dependencies [e4cb317]
- Updated dependencies [caf62f2]
- Updated dependencies [ff49130]
- Updated dependencies [7650782]
  - @kassis/addon-api@0.3.0
  - @kassis/adk-protocol@0.3.0
  - @kassis/addon-sdk@0.3.0
  - @kassis/addon-testkit@0.3.0
