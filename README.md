# kassis-adk

The Kassis addon development kit. Clients use it to build, certify, sign and package
addons for a Kassis instance without access to the Kassis source.

Published packages (npmjs.com, public, scope `@kassis`):

| Package | Role |
| --- | --- |
| `@kassis/addon-sdk` | Addon contract: `AddonContext` types, manifest v2 schema, KADK codes |
| `@kassis/addon-cli` | `kassis-addon` and `kassis-adk-mcp` commands |
| `@kassis/adk-core` | Command library behind the CLI and the MCP server |
| `@kassis/adk-protocol` | Canonical JSON, content hash, signature verify, publisher trust |
| `@kassis/addon-testkit` | Assertions for addon packs |
| `@kassis/mcp-contract` | Typed MCP tool contract |

`@kassis/host-sdk`, `@kassis/addon-ui` and `@kassis/agent-kit` belong to the Kassis app. They are published from the Kassis repository, and the kit installs them from npm.

## Work in this repository

```
npm install
npm run build
npm run gate
```

`npm run gate` builds every package, runs the boundary and docs checks, packs each
package, and runs the kit tests. Run it before every push.

Client documentation is under `docs/developer/technical/adk`. Maintainer notes are in
`docs/developer/technical/adk/maintainers.md`.

## Release

Merging a **Version Packages** pull request to `main` runs
[`.github/workflows/release.yml`](./.github/workflows/release.yml). That job publishes
the changesets fixed group with npm Trusted Publishing, checks each version with
`npm view`, signs the air-gap zip, and attaches it to the GitHub release. A maintainer
approves the `npm-publish` environment first.

A local dry run does not upload. See [docs/publishing.md](./docs/publishing.md)
(`npm run publish:packages:dry`).
