---
id: kit-release
title: Kit release
summary: Changesets fixed group, npm publish of latest and next, tarball signing, and the air-gap bundle
kind: cross-cutting
group: release
aliases:
  [
    release,
    changesets,
    publish,
    npm publish,
    next,
    latest,
    Version Packages,
    cosign,
    snapshot,
  ]
touches: [packages, release, docs]
related: [addon-api, maintainer-tools, clean-room, kit-quality]
owns:
  - tools/release/**
  - .github/workflows/release.yml
  - .changeset/**
verified: 2026-12-12
---

# Kit release

One changesets fixed group. A push to `main` publishes the `next` dist-tag. Merging the Version Packages pull request publishes `latest`.

## Start here

- `.github/workflows/release.yml`: the only kit release workflow
- `tools/release/publish-packages.mjs`: npm publish of the packed tarballs
- `tools/release/adk-kit-release.mjs`: build, test, publint, pack
- `tools/release/snapshotNext.mjs`: `<version>-next-<sha>` without a commit
- `tools/release/signCodingProfiles.mjs`: signs the version 3 profile
- `tools/release/signLabFixture.mjs`: signs the lab copy of the reference addon
- `.changeset/config.json`: the fixed group
- `docs/developer/technical/adk/maintainers.md`: secrets, tags, and the lab key

## Where it lives

- Publish library: `tools/release/publishPackagesLib.mjs` and `tools/release/adkKitReleaseLib.mjs`.
- Template pin: `tools/release/pinTemplateKitVersion.mjs`.
- Lab zip: `tools/release/labFixture.mjs` and `tools/release/labFixtureZip.mjs`.
- Pack checks: `tools/release/checkPublishPacks.mjs`.
- Changesets: `.changeset/`. One markdown file per public change.
- Client publish page: `docs/developer/technical/adk/publishing.md`. Maintainer notes also sit in `docs/publishing.md`.

## Gotchas

- Do not write the version number anywhere except the fixed group. `pinTemplateKitVersion.mjs` stamps the template at pack time.
- A public package change needs a changeset. Internal gate and map edits do not.
- A new public package goes into `FALLBACK_PUBLISH_ORDER` in `tools/release/publishPackagesLib.mjs`, after the packages it depends on.
- `KIT_PUBLISHER_PRIVATE_KEY` and `KIT_LAB_FIXTURE_PRIVATE_KEY` are GitHub secrets. Never commit a private key.
- The air-gap bundle script lives in `tools/adk/airgap-bundle.mjs` (`maintainer-tools`), and the workflow calls it from this release.

## Tests

- `__tests__/unit/backend/ops/publishPackages.test.js`
- `__tests__/unit/backend/ops/adkKitRelease.test.js`
- `__tests__/unit/backend/ops/signCodingProfiles.test.ts`
- `__tests__/unit/backend/ops/labFixture.test.js`
