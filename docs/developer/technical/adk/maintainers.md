# ADK kit maintainers

**Status:** GA
**Version checked:** 2026-10-28
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-12-07

This page is for people who build, verify, and ship the Addon Development Kit from the **kassis-adk** repository. Addon developers who install `@kassis/addon-cli` from the registry should use the other ADK pages and [Install](./install.md).

## Workspace packages and CLI entry

Inside this checkout, `tools/adk/kassis-addon.mjs` and `tools/adk/kassis-adk-mcp.mjs` are wrappers. They load `packages/addon-cli/src/kit/cli/`. Start and stop the local addon page with [Open the local ADK page](./ui-page.md). From this repository root:

```powershell
node --experimental-strip-types tools/adk/kassis-addon.mjs ui "C:\path\to\the-addon"
$env:KASSIS_ADK_TOKEN = "<the key copied from the site>"
node --experimental-strip-types tools/adk/kassis-addon.mjs ui "C:\path\to\the-addon"
```

The packed bin `packages/addon-cli/bin/kassis-addon.mjs` loads `packages/addon-cli/lib/` when that folder exists. That copy can omit `ui`. The trial notes are in `docs/plans/first-addon-trial.md`. The published bins are `packages/addon-cli/bin/kassis-addon.mjs` and `packages/addon-cli/bin/kassis-adk-mcp.mjs`. After prepack they load `lib/`; before that they load the same `src/kit/cli` files. They do not load `@kassis/adk-core`. Prepack copies client docs from the package mirror. Refresh that mirror with `node tools/adk/sync-client-docs.mjs` before packing when the client pages changed. Prepack copies `templates/kassis-addon`, `packages/addon-api/trust/publisher-trust.json`, and `packages/addon-api/keys/addon_verification_public.key`. Those two files ship in `@kassis/addon-api`. The host reads the trust seed from the installed package. There is no host copy, and `npm run ci:packages:addon-sdk-boundary` keeps the sync lists empty. `packages/addon-cli/lib` is gitignored prepack output.

Public workspaces live under `packages/`. Offline maintainer pack:

```bash
npm pack --pack-destination ./packs ./packages/addon-api
npm pack --pack-destination ./packs ./packages/addon-sdk
npm pack --pack-destination ./packs ./packages/addon-cli
npm pack --pack-destination ./packs ./packages/addon-testkit
```

An addon installs those four. `@kassis/adk-core`, `@kassis/adk-protocol`, and `@kassis/mcp-contract` re-export them for one minor and are deprecated. All seven names are one changesets `fixed` group in `.changeset/config.json`. They share the `version` in each `package.json`. Do not write that number anywhere else. `npm pack` runs prepack and ships `dist`. Inside this checkout the package entry stays `src/` so Node can run the TypeScript. `HOST_API_VERSION` stays `1.0.0`. See the [semver policy](../addons/semver-policy.md).

Canonical JSON, content hash (`contentHash` and `uiContentHash`), Ed25519 verify, publisher trust evaluation, and the deployment evidence summary are `@kassis/addon-api` (`packages/addon-api/src/protocol`). `@kassis/adk-protocol` re-exports that entry. The content-hash scope file is `packages/addon-api/src/protocol/addonContentHash.config.json`. The publisher trust seed is `packages/addon-api/trust/publisher-trust.json`, exported as `@kassis/addon-api/trust/publisher-trust.json`. The host loads it from the installed package. Do not edit the seed or the verification public key. Enable imports the mandatory contract from `@kassis/addon-api/mandatory-contract`. `@kassis/adk-core/mandatory-contract` re-exports it for one minor.

`node scripts/adk-clean-room.mjs` packs the four public packages, installs those tarballs in an empty folder, and imports each entry with plain Node.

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

The bundle contains the template, the public verification key, `sbom.json`, tarballs for `@kassis/addon-api`, `@kassis/addon-sdk`, `@kassis/addon-cli`, `@kassis/addon-testkit`, and the fixed-group packages those four depend on (`@kassis/adk-protocol`), `packages/adk-core` sources, the CLI entry `tools/adk/kassis-addon.mjs`, and `checksums.txt`. It refuses to include the private signing key. `tools/adk/kassis-addon.mjs` is a wrapper. The command script and the engine modules live in `packages/addon-cli`. `tools/adk` keeps that wrapper, the MCP wrapper, API surface, the air-gap bundle, package SBOM, client-doc sync, and tarball signing. Coding profiles live only in `packages/addon-api/profiles`.

## Clean-room verification

```bash
node scripts/adk-clean-room.mjs
node scripts/adk-clean-room.mjs --airgap --bundle=./airgap
```

The script packs `@kassis/addon-api`, `@kassis/addon-sdk`, `@kassis/addon-cli`, and `@kassis/addon-testkit`, plus every fixed-group package those four depend on. That set includes `@kassis/adk-protocol`. It does not pack `@kassis/mcp-contract` or `@kassis/adk-core` unless one of the four depends on them. It installs those tarballs in an empty folder with `npm install --no-package-lock`, and npm overrides pin each `@kassis` package to its tarball so the current version is not fetched from the registry. It then runs `kassis-addon init`, scaffolds every scaffold kind including tier 2 `capability`, reinstalls dependencies, then `build`, `test`, `check`, `conformance`, and `package` on a tier 2 rung 3 addon with `signature` and `contentHash`. A new scaffold depends on `@kassis/addon-api`, which is one of the four. The script does not deploy to an instance and does not approve a request. When `ghcr.io/kassis-ai/kassis-devhost:latest` is published it starts `kassis-addon dev` and checks addon health, the UI module in the import map, and that the scaffolded MCP tool is forwarded. Local and pull request package checks can skip a missing or private preview. Push, scheduled and manually dispatched client journeys require anonymous access and a successful response from the scaffolded MCP tool. `.github/workflows/adk-clean-room.yml` runs this on every push to `main`, on pull requests that touch the kit, and weekly.

`--airgap` runs only when the bundle directory is already populated. It checks `checksums.txt`, installs with `file:` tarballs from the bundle, and refuses the npm registry. While the bundle is written, its `npm-cache` is primed online with the ranges the scaffold writes (`react@^19.3.1`, `react-dom@^19.3.1`, `@types/react@^19.2.0`, `express@^5.3.0`) and with the toolchain tarballs (every template devDependency: `esbuild`, `typescript`, `vite`, `@types/react`). The offline install then resolves those ranges from that cache instead of asking the registry for a newer tarball. A toolchain package is primed from its tarball, so its registry range is not cached: the offline addon install pins each one to its `file:` tarball, and `AIRGAP_TOOLCHAIN` must list every template devDependency.

## Kit release

`.github/workflows/release.yml` is the only kit release. A push to `main` opens a **Version Packages** pull request when changesets are waiting. Merging that pull request publishes. `workflow_dispatch` runs only that publish job for the version already in the fixed group, still on the `npm-publish` environment, and skips a version that is already on npm. It does not open a version pull request and it does not publish `next`. The job reads the single changesets `fixed` group from `.changeset/config.json`. It does not keep a second package list, so a package added to the group is built, tested, and published with the rest. Every package in the group must share one version.

Every push to `main` also runs the `next` job. `node tools/release/snapshotNext.mjs` sets the fixed group to `<version>-next-<sha>` and does not commit. The job pins the addon template, signs coding profiles, and signs the lab reference addon, then runs `node tools/release/adk-kit-release.mjs build` before publint, pack, and `--tag=next`. The scaffold dependencies for that snapshot are exact versions, because a caret range on a prerelease also matches the stable release. If the registry puts that prerelease on `latest` (it does that on the first publish of a package), the job puts the previous `latest` back, or removes `latest` when there was none. That dist-tag repair needs the trusted publisher's `npm dist-tag` permission. The job does not wait on the `npm-publish` environment and does not set a GitHub environment. `publish-packages.mjs` prints npm publish's stdout, stderr, and exit code. A non-zero exit is the failure. After a zero exit it retries `npm view` for about three minutes. Registry lag past that budget prints a warning and the job continues, because npm publish already exited 0. It fails closed when `KIT_PUBLISHER_PRIVATE_KEY` is unset, so no snapshot is published until that secret exists. The lab step prints `blocked` and the job continues when `KIT_LAB_FIXTURE_PRIVATE_KEY` is unset.

The publish job waits for the GitHub environment `npm-publish`. It builds the unpinned tree, runs the kit unit tests (not the full monorepo suite), then pins the template, signs coding profiles and the lab reference addon, and builds the group again so the published tarballs include that pin and those signatures. It then runs publint and are-the-types-wrong. publint packs with npm scripts ignored, so that check writes the CLI `lib/` bundle first and removes it when it is done. It packs each package, and writes a CycloneDX SBOM (`sbom.cdx.json`). It signs the tarballs, `checksums.txt`, and the air-gap zip with cosign, reading `COSIGN_PRIVATE_KEY` and `COSIGN_PASSWORD`. It publishes those exact tarballs with npm Trusted Publishing (`npm publish --access public`). npm's output is on the job log, and a non-zero npm exit fails the job. A zero exit then runs `npm view` against a fresh cache and retries for about three minutes, because the registry can take that long to show a version that just published. It fails if the version is still missing. A version already on npm is skipped. It adds `--provenance` only when the repository is public and the runner is GitHub-hosted, because npm refuses provenance from a private repository. It then attaches `kassis-adk-X.Y.Z-airgap.zip`, its `.sha256`, and its `.sig` to the GitHub release `adk/vX.Y.Z`. `verify.sh` inside the zip checks `checksums.txt` with the bundled `cosign.pub`. Compare that public key with the copy distributed on a separate channel before trusting the bundle.

Repository secrets, set in GitHub and not committed:

| Secret | Role |
| --- | --- |
| `COSIGN_PRIVATE_KEY` | Same key as the [client release pipeline](../deployment/release-pipeline.md). The workflow reads it only as an environment variable for `cosign sign-blob`. |
| `COSIGN_PASSWORD` | Password for that key. |
| `KIT_PUBLISHER_PRIVATE_KEY` | PKCS8 DER hex of the kit publisher key (P28). Not the cosign key. The release signs coding profiles with it and stops when it is unset. |
| `KIT_LAB_FIXTURE_PRIVATE_KEY` | PKCS8 DER hex of a lab-only Ed25519 publisher key. The release signs `acme-swift-approval` with it. Not the kit publisher key and not the cosign key. When it is unset the step prints `blocked` and the rest of the release continues. |

`deploy/release/cosign.pub` is the matching public key. This release does not replace that file. On npmjs.com, link Trusted Publishing for each package in the fixed group to this repository and the workflow file `release.yml`. The `next` job has no GitHub environment, so that publisher entry must leave the environment name blank, allow `npm publish`, and allow `npm dist-tag`. The publish job's OIDC token includes environment `npm-publish`, so add a second trusted publisher for the same workflow with environment name `npm-publish` and `npm publish` allowed. One entry cannot match both jobs. Create the GitHub environment `npm-publish` with a required reviewer before merging the first Version Packages pull request. A local dry run is `npm run publish:packages:dry`. Do not publish from a workstation with a copied token in the repo.

## Reference addon (repository CI)

`__tests__/fixtures/acme-swift-approval` is the BRD-ADK-001 Mode A addon (`acme-swift-approval`, publisher `acme`, tier 2). `node scripts/adk-reference-build.mjs` packs the kit tarballs. `@kassis/host-sdk`, `@kassis/addon-ui`, and `@kassis/agent-kit` are not in this repo and are not on npm, so the script packs a resolve stub for each. It copies the fixture outside the checkout and certifies it twice. The second pass signs with `kassis-addon keys generate --publisher=acme` and packages. The private key stays in `~/.kassis/keys`. The script does not deploy and does not register the key.

`node scripts/adk-reference-build.mjs --check-fixture` only checks the fixture id, publisher, tier and that `GAPS.md` names FR-57 and FR-60.

The kit release signs a separate copy of that fixture for the live lab. `node tools/release/signLabFixture.mjs` reads `KIT_LAB_FIXTURE_PRIVATE_KEY` and writes `dist/lab-fixture/acme-swift-approval.addon` plus `dist/lab-fixture/lab-publisher.pub`. The testkit build copies those files to `dist/fixtures/` so the published package ships them. The public key is the SPKI DER hex derived from the secret. When Joe commits `packages/addon-testkit/fixtures/lab-publisher.pub`, the release checks that file against the secret and still writes the dist copy from that match. Until that file exists, the dist copy is the secret-derived public key. `packages/addon-api/trust/publisher-trust.json` must not list this key. The lab host trusts it only through its own publisher trust file.

The script does not create a key and does not sign with `KIT_PUBLISHER_PRIVATE_KEY`. It reads that variable only to refuse a lab secret that is the same key. A missing lab secret prints `blocked` and exits 0. A secret that is not an Ed25519 key, that matches the production publisher key, or that does not match the committed public key fails this step. **Needs Joe:** generate the lab key pair, set the secret, and commit the public key. On a machine outside this repository:

```bash
node --input-type=module -e "
import crypto from 'node:crypto';
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const pub = publicKey.export({ type: 'spki', format: 'der' }).toString('hex');
const priv = privateKey.export({ type: 'pkcs8', format: 'der' }).toString('hex');
process.stderr.write('Write this public hex to packages/addon-testkit/fixtures/lab-publisher.pub\n');
process.stdout.write(pub + '\n');
process.stderr.write('Set KIT_LAB_FIXTURE_PRIVATE_KEY to the next line. Do not commit it.\n');
process.stderr.write(priv + '\n');
"
```

Commit only the public hex and a trailing newline. Put the private hex in the GitHub secret. Do not add the public key to `publisher-trust.json`.

## Host live lab and dev host image

The host live lab, the server Dockerfiles, and the dev host image build live in the Kassis repository. This repository does not start Postgres and does not build a host image.

`kassis-addon dev` uses `ghcr.io/kassis-ai/kassis-devhost:latest` unless `--image`, `KASSIS_DEVHOST_IMAGE`, or `~/.kassis/devhost.json` names another image. The public preview runs the mounted tier 2 addon in an isolated runner and serves the scaffold UI. After publishing `next`, a separate read-only release job runs `node scripts/adk-published-journey.mjs`. It pulls anonymously, checks that the published CLI matches the release commit and tests a newly built addon.

Nightly host conformance needs a full private Kassis lab with the reference addon installed. Configure the repository variable `KASSIS_LAB_URL` with its HTTPS URL and the secret `KASSIS_LAB_TOKEN` with a lab credential. Never send a lab credential to the public preview. A preview test cannot verify full host permissions or isolation.

## Coding-agent profile sources

The signed profile is `packages/addon-api/profiles/addon-coding-agent.json` (version 2). Version 1 stays at `packages/addon-api/profiles/addon-coding-agent.v1.json`. The version 3 draft is `packages/addon-api/profiles/addon-coding-agent.v3.draft.json`. `packages/adk-core/profiles` is a link to that directory. The CLI build copies the files into `dist`, and prepack copies them beside `lib/`. Do not add a second copy under `tools/adk`. Do not hand-edit a signed JSON file.

`node tools/release/signCodingProfiles.mjs` reads `KIT_PUBLISHER_PRIVATE_KEY`, signs the version 3 draft, and writes `addon-coding-agent.v3.json` and the default `addon-coding-agent.json` only after the signature verifies against `packages/addon-api/keys/addon_verification_public.key`. The draft file stays unsigned. The release workflow runs this before the CLI build and before the `next` publish, so the packed tarball carries the signed profile. It does not create a key. **Needs Joe: P28** — mint the kit publisher key, set that secret, and confirm the committed public key is its pair. Until then the step fails and writes nothing. Kassis `tools/signing/sign-coding-profile.mjs` must stop signing into a sibling kit checkout.

## Code quality

`npm run hooks:install` points Git at `.githooks` for this clone. The commit hook runs `npm run ci:size:files`, `npm run ci:code-map`, `npm run ci:skills:copies`, and `npm run lint`. The push hook runs `npm run gate:local`: those four, the kit import boundary, the client-doc mirror, and the lockfile platform check. It does not build the packages and does not run Vitest. `npm run gate` does, and `.github/workflows/ci.yml` runs that gate. The full gate also runs the guardrail catalogue, the client-doc path check, and the CLI pack check.

A production file under `packages/`, `tools/`, `scripts/`, or `templates/` stays at or under 300 lines. Files already over that limit are listed in `tools/ci/file-size-baseline.json`. A new file over the limit, or a listed file that grows, fails the check. When a file shrinks, run `npm run ci:size:files:update` so the baseline follows it down.

The code map is `.agents/code-map/`. Cards in `features/` are hand-written. `npm run code-map:build` rewrites `INDEX.md` and `layers/`. Grep the index before a wide search, and update the owning card in the same change. `npm run code-map:which -- <file>` names the card for a file.

Agent skills for this repo are installed three times, with the same bytes: `.cursor/skills/`, `.agents/skills/`, and `.github/skills/`. Edit the Cursor copy and copy it to the other two. `npm run ci:skills:copies` fails when they differ. `kassis-skills/` is a different set: those skills are copied into addon projects.

## Changelog

| Date       | Change                                                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-08 | The local page reads `tier` from the addon manifest. The checkout command for that page stays on this page. The first-addon trial record moved to `docs/plans/first-addon-trial.md`. |
| 2026-12-08 | Commit and push hooks, a code map, a 300-line ratchet, and three copies of the kit agent skills. `npm run gate:local` is the fast check. `npm run gate` still builds and tests. |
| 2026-12-07 | The publish job builds the unpinned tree, runs kit unit tests, then pins, signs, and builds again. Next-channel registry lag after a successful npm publish is a warning. The stable publish still fails when the version stays invisible. |
| 2026-12-07 | Packed installs include fixed-group dependencies such as `@kassis/adk-protocol`, so the kit gate does not need that version on npm. `workflow_dispatch` publishes the current stable version. npm publish output is printed, and the registry check retries for about three minutes. |
| 2026-12-07 | The next and publish jobs build the fixed group before publint. The air-gap npm cache is primed with the scaffold dependency ranges. `changesets/action` v2 is called with `version-script`, `pr-title`, and `commit-message`. |
| 2026-12-07 | The release signs `acme-swift-approval` with `KIT_LAB_FIXTURE_PRIVATE_KEY` and ships `dist/fixtures/acme-swift-approval.addon` plus `dist/fixtures/lab-publisher.pub` in `@kassis/addon-testkit`. A missing secret prints `blocked` and does not stop the release. The production trust file does not list that key. |
| 2026-12-07 | `deploy/release/cosign.pub` matches the Kassis release key. Its SHA-256 is in [Install](./install.md). |
| 2026-12-07 | The clean room packs the four public packages and does not pack `@kassis/mcp-contract`. The host live lab and the server Dockerfiles are documented in the Kassis repository. |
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
