# ADK kit maintainers

**Status:** GA
**Version checked:** 2026-10-28
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-11-19

This page is for people who build, verify, and ship the Addon Development Kit from the **kassis** repository. Addon developers who install `@kassis/addon-cli` from the registry should use the other ADK pages and [Install](./install.md).

## Workspace packages and CLI entry

Inside the kassis checkout, `kassis-addon` is `tools/adk/kassis-addon.mjs`. `npm run create-addon` forwards to `init`. The MCP server entry is `tools/adk/kassis-adk-mcp.mjs`. Those two files are wrappers. `@kassis/addon-cli` bin and prepack load `@kassis/adk-core/cli/kassis-addon` and `@kassis/adk-core/cli/kassis-adk-mcp`. They do not resolve `tools/adk`. Prepack copies client docs from the package mirror. Refresh that mirror with `node tools/adk/sync-client-docs.mjs` before packing when the client pages changed. Prepack copies `templates/kassis-addon`, `packages/addon-api/trust/publisher-trust.json`, and `packages/addon-api/keys/addon_verification_public.key`. Those two files ship in `@kassis/addon-api`. The host reads the trust seed from the installed package. There is no host copy, and `npm run ci:packages:addon-sdk-boundary` keeps the sync lists empty. `npm run ci:adk:extraction-manifest` lists every relative import into a moving path and every checkout file the kit still opens (`docs/plans/remediation/adk-extraction-manifest.json`). It does not scan `packages/addon-cli/lib`. That folder is gitignored prepack output, and the same reads are already recorded from the source files.

Public workspaces live under `packages/`. Offline maintainer pack:

```bash
npm pack --pack-destination ./packs ./packages/addon-api
npm pack --pack-destination ./packs ./packages/addon-sdk
npm pack --pack-destination ./packs ./packages/addon-cli
npm pack --pack-destination ./packs ./packages/addon-testkit
```

An addon installs those four. `@kassis/adk-core`, `@kassis/adk-protocol`, and `@kassis/mcp-contract` re-export them for one minor and are deprecated. All seven names are one changesets `fixed` group in `.changeset/config.json`. They share the `version` in each `package.json`. Do not write that number anywhere else. `npm pack` runs prepack and ships `dist`. Inside this checkout the package entry stays `src/` so Node can run the TypeScript. `HOST_API_VERSION` stays `1.0.0`. See the [semver policy](../addons/semver-policy.md).

Canonical JSON, content hash (`contentHash` and `uiContentHash`), Ed25519 verify, publisher trust evaluation, and the deployment evidence summary are `@kassis/addon-api` (`packages/addon-api/src/protocol`). `@kassis/adk-protocol` re-exports that entry. The content-hash scope file is `packages/addon-api/src/protocol/addonContentHash.config.json`. The publisher trust seed is `packages/addon-api/trust/publisher-trust.json`, exported as `@kassis/addon-api/trust/publisher-trust.json`. The host loads it from the installed package. Do not edit the seed or the verification public key. Enable imports the mandatory contract from `@kassis/addon-api/mandatory-contract`. `@kassis/adk-core/mandatory-contract` re-exports it for one minor.

`node scripts/pack-public-packages.mjs` builds the six dist packages, packs them, installs those tarballs in an empty folder, imports each entry with plain Node, and type-checks the public subpaths.

## API report gate

Every package with `api-extractor.json` commits `etc/<name>.api.md`. `node tools/ci/check-kit-api-reports.mjs` regenerates the report and fails when it differs. A diff from the base branch needs a changeset. A removed or changed signature needs a breaking bump (a minor while the package is 0.x) and, on a pull request, the `api-review` label. The kit gate and `ci.yml` run this check. `--write` updates the committed reports.

## Signed npm tarballs

```bash
npm pack
node tools/adk/sign-tarball.mjs <file.tgz> --key=<private-key-hex-file>
```

## Kit SBOM and air-gap bundle

```bash
node tools/adk/package-sbom.mjs
node tools/adk/airgap-bundle.mjs --out=./airgap
```

The bundle contains the template, the public verification key, `sbom.json`, tarballs for `@kassis/addon-api`, `@kassis/addon-sdk`, `@kassis/addon-cli`, and `@kassis/addon-testkit`, `packages/adk-core` sources, the CLI entry `tools/adk/kassis-addon.mjs`, and `checksums.txt`. It refuses to include the private signing key. `tools/adk/kassis-addon.mjs` is a wrapper. The command script and the engine modules live in `packages/addon-cli`. `tools/adk` keeps that wrapper, the MCP wrapper, API surface, the air-gap bundle, package SBOM, client-doc sync, and tarball signing. Coding profiles live only in `packages/addon-api/profiles`.

## Clean-room verification

```bash
node scripts/adk-clean-room.mjs
node scripts/adk-clean-room.mjs --airgap --bundle=./airgap
```

The script packs the four kit tarballs and still packs `@kassis/mcp-contract` beside them, then installs those tarballs in an empty folder with `npm install --no-package-lock`. It then runs `kassis-addon init`, scaffolds every scaffold kind including tier 2 `capability`, reinstalls dependencies, then `build`, `test`, `check`, `conformance`, and `package` on a tier 2 rung 3 addon with `signature` and `contentHash`. A new scaffold depends on `@kassis/addon-api`, which is one of the four. The script does not deploy to an instance and does not approve a request.

`--airgap` runs only when the bundle directory is already populated. It checks `checksums.txt`, installs with `file:` tarballs from the bundle, and refuses the npm registry.

## Kit release

`.github/workflows/release.yml` is the only kit release. A push to `main` opens a **Version Packages** pull request when changesets are waiting. Merging that pull request publishes. The job reads the single changesets `fixed` group from `.changeset/config.json`. It does not keep a second package list, so a package added to the group is built, tested, and published with the rest. Every package in the group must share one version.

Every push to `main` also runs the `next` job. `node tools/release/snapshotNext.mjs` sets the fixed group to `<version>-next-<sha>` and does not commit. The job then publishes with `--tag=next`. That publish does not move the `latest` dist-tag and does not wait on the `npm-publish` environment.

The publish job waits for the GitHub environment `npm-publish`. It runs publint and are-the-types-wrong, builds the group, runs the kit unit tests (not the full monorepo suite), packs each package, and writes a CycloneDX SBOM (`sbom.cdx.json`). It signs the tarballs, `checksums.txt`, and the air-gap zip with cosign, reading `COSIGN_PRIVATE_KEY` and `COSIGN_PASSWORD`. It publishes those exact tarballs with npm Trusted Publishing (`npm publish --access public`), then runs `npm view` and fails if the registry does not show that version. A version already on npm is skipped. It adds `--provenance` only when the repository is public and the runner is GitHub-hosted, because npm refuses provenance from a private repository. It then attaches `kassis-adk-X.Y.Z-airgap.zip`, its `.sha256`, and its `.sig` to the GitHub release `adk/vX.Y.Z`. `verify.sh` inside the zip checks `checksums.txt` with the bundled `cosign.pub`. Compare that public key with the copy distributed on a separate channel before trusting the bundle.

Repository secrets, set in GitHub and not committed:

| Secret | Role |
| --- | --- |
| `COSIGN_PRIVATE_KEY` | Same key as the [client release pipeline](../deployment/release-pipeline.md). The workflow reads it only as an environment variable for `cosign sign-blob`. |
| `COSIGN_PASSWORD` | Password for that key. |
| `KIT_PUBLISHER_PRIVATE_KEY` | PKCS8 DER hex of the kit publisher key (P28). Not the cosign key. The release signs coding profiles with it and stops when it is unset. |

`deploy/release/cosign.pub` is the matching public key. This release does not replace that file. On npmjs.com, link Trusted Publishing for each package in the fixed group to this repository and the workflow file `release.yml`. Create the `npm-publish` environment with a required reviewer before merging the first Version Packages pull request. A local dry run is `npm run publish:packages:dry`. Do not publish from a workstation with a copied token in the repo.

## Reference addon (repository CI)

`__tests__/fixtures/acme-swift-approval` is the BRD-ADK-001 Mode A addon (`acme-swift-approval`, publisher `acme`, tier 2). `node scripts/adk-reference-build.mjs` packs the public `@kassis` tarballs, copies the fixture outside the checkout, and certifies it twice. The second pass signs with `kassis-addon keys generate --publisher=acme` and packages. The private key stays in `~/.kassis/keys`. The script does not deploy and does not register the key.

`node scripts/adk-reference-build.mjs --check-fixture` only checks the fixture id, publisher, tier and that `GAPS.md` names FR-57 and FR-60.

## ADK live lab

The ADK live lab workflow (`.github/workflows/adk-live-lab.yml`) runs every day at 05:30 UTC and when someone starts it by hand. It does not expect a stack that is already up, and it does not deploy to the cloud demo.

`node scripts/adk-live-lab-stack.mjs` builds `kassis-backend:prod`, the `devhost` image from this commit (`KASSIS_DEVHOST_IMAGE`, default `kassis-devhost:commit`), the nginx image and the MCP image. It starts postgres, redis, backend, nginx and mcp-http from `docker-compose.yml` plus `deploy/docker/adk-live-lab.compose.yml`. Postgres loads the day-0 schema and `database/seeds/core`. `npm run release:apply` then applies the release ledger. Optional demo seeds stay skipped. The live checks run after that, with `KASSIS_DEVHOST_IMAGE` set to the image just built and `KASSIS_LAB_URL` set to `http://localhost`.

`node scripts/adk-live-lab.mjs --only=H` then deploys the reference addon `acme-swift-approval` and disables and enables it while `GET /api/v1/adk/version` is in a loop. The signing key for that run is generated in the lab and written only to `KASSIS_PUBLISHER_TRUST_FILE` (`/addons-installed/lab-hot-toggle-trust.json`). The step removes that file and recreates the backend without it when it finishes. The workflow runs this after the L1–L22 checks. Packing `@kassis/host-sdk` falls back to a resolve stub when prepack stops because `packages/host-sdk/etc/host-sdk.api.md` is stale, and does not rewrite that report. Packing `@kassis/addon-cli` uses `--ignore-scripts` when prepack stops because the staged bundle still points at the repository.

The override lowers Postgres memory, gives schema init a longer health start period, and turns `TF_SERVICE_ENABLED` off. Backend, nginx and mcp-http start with `--no-deps`, so the runner does not start GPU Ollama, TensorFlow or the frontend image. Compose marks `kassis-network` external, so the starter creates that bridge network when it is missing and does not delete it on `--down`. Strict and non-strict mode, and the trust-file check, recreate only the backend with the same two compose files, `--no-build` and `--no-deps`. `METRICS_KEY` and `SYSTEM_API_TOKEN` come from the environment or from `secrets/metrics_key.txt` and `secrets/system_api_token.txt`. `node scripts/adk-live-lab-stack.mjs --down` stops the project and does not delete volumes. The release seed imports `pg` from `server/node_modules`, so the workflow runs `npm ci` in `server/` first.

## Host image troubleshooting

| What you see                                                         | What to do                                                                                                                                                                      |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend crash: `Cannot find module '@kassis/adk-protocol'` | The host imports that package for canonical JSON, content hash, trust, and evidence. `Dockerfile.server` copies and links `packages/adk-protocol` in every stage that copies `packages/addon-sdk`; production runs `node build.mjs` because `.dockerignore` drops `dist`. Rebuild the backend image when an old layer predates that change. |
| MCP crash: `Cannot find module '@kassis/adk-protocol'` | The MCP image loads the same signature and trust modules. `Dockerfile.mcp` copies `packages/adk-protocol`, runs `node build.mjs`, and links `node_modules/@kassis/adk-protocol`. Rebuild the MCP image when an old layer predates that change. |
| Enable crash: `Cannot find module '@kassis/adk-core/mandatory-contract'` | `Dockerfile.server` production and development copy `packages/adk-core` and link `@kassis/adk-core`. The workspace export points at `src/engine`, which is plain ESM, so the image does not compile `adk-core` dist. The dev entrypoint links the package when a node_modules volume is stale. |

## Coding-agent profile sources

The signed profile is `packages/addon-api/profiles/addon-coding-agent.json` (version 2). Version 1 stays at `packages/addon-api/profiles/addon-coding-agent.v1.json`. The version 3 draft is `packages/addon-api/profiles/addon-coding-agent.v3.draft.json`. `packages/adk-core/profiles` is a link to that directory. The CLI build copies the files into `dist`, and prepack copies them beside `lib/`. Do not add a second copy under `tools/adk`. Do not hand-edit a signed JSON file.

`node tools/release/signCodingProfiles.mjs` reads `KIT_PUBLISHER_PRIVATE_KEY`, signs the version 3 draft, and writes `addon-coding-agent.v3.json` and the default `addon-coding-agent.json` only after the signature verifies against `packages/addon-api/keys/addon_verification_public.key`. The draft file stays unsigned. The release workflow runs this before the CLI build and before the `next` publish, so the packed tarball carries the signed profile. It does not create a key. **Needs Joe: P28** — mint the kit publisher key, set that secret, and confirm the committed public key is its pair. Until then the step fails and writes nothing. Kassis `tools/signing/sign-coding-profile.mjs` must stop signing into a sibling kit checkout.

## Changelog

| Date       | Change                                                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-07 | Publisher trust ships in `@kassis/addon-api`. The API report gate is `tools/ci/check-kit-api-reports.mjs`. `release.yml` publishes `latest` from a Version Packages merge and a `next` snapshot on every main push. |
| 2026-12-07 | The release signs coding profiles with `KIT_PUBLISHER_PRIVATE_KEY` before pack. Needs Joe: P28 for that key. `deploy/release/cosign.pub` is unchanged. |
| 2026-12-07 | `.github/workflows/release.yml` publishes the fixed group after a Version Packages merge. Trusted Publishing replaces the staged token. Cosign still reads `COSIGN_PRIVATE_KEY`. `deploy/release/cosign.pub` is unchanged. The addon verification public key is read from `packages/addon-api/keys`. |
| 2026-11-19 | The extraction manifest check skips `packages/addon-cli/lib`. A local `npm pack` of the CLI no longer fails the gate on reads the source files already list. |
| 2026-11-19 | Prepack and the air-gap bundle read the public key from `packages/adk-core/keys`. CI fails if those bytes differ from `server/keys`. The extraction manifest lists the checkout files the kit still opens, including `publisher-trust.json` and `templates/kassis-addon`. |
| 2026-11-19 | Coding profiles live only in `packages/adk-core/profiles`. The package build copies that directory into dist. Packed `init` writes the `kassis-addon` command. |
| 2026-11-19 | `@kassis/addon-cli` bin and prepack load `@kassis/adk-core` CLI entries and kit files from package exports. Prepack does not resolve `tools/adk`. The pack reads `packages/adk-core/profiles`. |
| 2026-11-19 | `Dockerfile.mcp` copies and links `@kassis/adk-protocol`. The backend image copies and links `@kassis/adk-core` for `@kassis/adk-core/mandatory-contract` and no longer copies `tools/adk` evidence or contract wrappers. |
| 2026-11-19 | ADK engine and the two CLI scripts live in `packages/adk-core`. `npm pack` of that package ships `dist`. `tools/adk` keeps repo maintenance and thin wrappers. The publisher seed file stays under `server/core/addon-platform/trust/`. |
| 2026-11-19 | `Dockerfile.server` copies and builds `packages/adk-protocol` and links `@kassis/adk-protocol` for production and development targets (S3.07). Dev entrypoint links the package when node_modules volumes are stale.             |
| 2026-11-19 | `@kassis/adk-protocol` is in the kit group at `0.1.0`. Content-hash scope and canonical JSON live in that package. The publisher seed file stays under `server/core/addon-platform/trust/`.                                   |
| 2026-11-19 | Tag `adk/v*` runs the kit release workflow: build, kit unit tests, provenance publish of the changesets fixed group, SBOM, and a cosign-signed air-gap zip on the GitHub release.                                              |
| 2026-11-19 | Client ADK pages no longer name repository paths. Maintainer-only commands and live-lab detail live on this page.                                                                                                              |
| 2026-11-16 | Live lab workflow runs `--only=H` after L1–L22; host-sdk prepack may fall back to a resolve stub when the API report is stale; addon-cli may pack with `--ignore-scripts` when prepack still points at the repository.             |
| 2026-10-28 | Clean room and air-gap bundle verify published tarballs without the kassis checkout. The production backend image copies `tools/adk/evidenceSummary.mjs` and links `/tools` for approval evidence after `server/` is flattened. |