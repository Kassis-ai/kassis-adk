# Signing and trust

**Status:** GA
**Version checked:** 2026-10-28
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-11-19

## Publisher keys

The instance trust store is the database (`platform_addon_publishers` and `platform_addon_publisher_keys`), merged with the publisher trust seed shipped in `@kassis/addon-api` (`@kassis/addon-api/trust/publisher-trust.json`). That file seeds publisher `kassis` so boot and unit tests can verify first-party addons before the database is up. The host reads it from the installed package. There is no separate host copy of the seed.

`KASSIS_PUBLISHER_TRUST_FILE`, when set, is a read-only JSON file in the same shape: `publishers` and `keys`, with key status `pending`, `current`, `previous`, or `revoked`. It is merged with the seeded file and the database. A `revoked` key in any source is revoked. A `suspended` publisher in any source is suspended.

`kassis` may sign tiers 1 and 2, and its id prefix `*` matches any addon id. A bank publisher is limited to tier 2. Each of its id prefixes must start with the publisher id and a hyphen, so publisher `acme` can sign `acme-tprm` and cannot sign `ubo-panel`. Tier 1 is refused for every publisher other than `kassis`. A key, a rotation, or a tier or prefix change stays pending until a second person approves it. If no approval policy is published, that change is refused.

`signing.keyId` on the manifest is the sha256 hex of the Ed25519 SPKI DER. The verifier loads that key. A bank key cannot sign `publisher: "kassis"`. A manifest with no `signing` block is verified only with the kassis current key, and only when `publisher` is `kassis` or the legacy first-party id `kassis-corp`. Any other publisher without `signing` is refused. `ADDON_VERIFICATION_PUBLIC_KEY` is only a bootstrap fallback for the kassis public key bytes.

Guardrail profiles still accept the kassis key, including a fingerprint listed as `previous` during rotation.

## Rotation and revocation

`current` and `previous` keys verify. `pending` does not, until an approver accepts it. Add the new key and wait for approval before you stop signing with the old one; approval moves the new key to `current` and the old one to `previous`.

Revocation is immediate and does not wait for approval. A revoked fingerprint is refused when signature checks are strict and when they are not. An invalid signature that is not a trust failure still warns and continues in non-strict mode, and only for `kassis` and `kassis-corp`. Any other named publisher is verified in strict mode whatever `ENABLE_STRICT_ADDON_SIGNATURES` says.

Addon load, deploy verification, and the MCP contribution loader call the same trust loader. A revocation emits `system.addon.publisher_trust.invalidated`. The in-process cache also expires after a short TTL, which covers a process that misses the event.

## Addon SBOM

`kassis-addon sbom` writes a CycloneDX document for the libraries this addon ships. `package` includes `sbom.json` in the `.addon` zip and in the content hash scope.

Signing npm kit tarballs is documented in [Maintainers](./maintainers.md). The kit release signs those tarballs, the checksum file, and the air-gap zip with the release key. The public key in that zip is the release key. It is not an addon publisher key, and this change does not replace it.

The same release signs the `addon-coding-agent` profile with the kit publisher key and ships that signature in `@kassis/addon-api`. That key is not the release key. Until the new publisher key exists, the release stops and does not invent a signature.

## Content hash and runtime UI

`contentHash` covers the addon files in the kit content-hash scope. `frontend/dist/**` is outside that hash. A client publisher (not first-party: `kassis`, `kassis-corp`, or empty) with a `ui` block also signs `uiContentHash` over `frontend/dist/**`. The host refuses the package when that field is missing or no longer matches, and does not serve the UI. First-party addons build that folder in the server image after the manifest is signed, so they do not carry `uiContentHash`. `frontend/src/**`, `frontend/node_modules/**`, `.kassis/**`, `.cursor/**`, `.claude/**`, `.github/**`, `evidence/**` and `test/**` are outside the hash too. A scope change changes every hash. Re-sign with `npm run sign:addons`.

`GET /addons-ui/<id>/*` is served only when that addon passed the signature gate on its last load and is enabled. Each response re-checks the content-hash and UI-hash cache fingerprints (file size, mtime and ctime) and does not re-read file bytes when those fingerprints still match. Any other case is 404.

Loading an addon runs this gate before the host registers anything for it, so a package refused for its signature or `contentHash` leaves no frontend, table-prefix or license-feature entry. Install and update run the same gate on the staged copy before it is promoted or committed ([Managing addons](../addons/managing-addons.md#install-and-update-one-folder-per-attempt)).

The runtime UI catalog entry carries `contentHash`. The loader appends it as a query string (`?contentHash=`), so a browser cache does not mix versions.

## Changelog

| Date       | Change                                                                                                                                                                                                                                                                                                                              |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-07 | The kit release signs the `addon-coding-agent` profile with the kit publisher key. That key is not the release key. |
| 2026-12-07 | The publisher trust seed ships in `@kassis/addon-api`. The host reads that package. The old host seed file is gone.                                                                                                                                                                                                                 |
| 2026-12-07 | Kit release signatures stay on the existing release public key. Addon publisher keys on this page are unchanged.                                                                                                                                                                                                                    |
| 2026-11-19 | Content-hash scope is the kit scope. The file path lives on [Maintainers](./maintainers.md).                                                                                                                                                                                                                                         |
| 2026-11-19 | Client docs use `kassis-addon sbom`; kit tarball signing moved to [Maintainers](./maintainers.md).                                                                                                                                                                                                                                    |
| 2026-11-11 | The signature and `contentHash` gate runs before any host registration when an addon loads; a failed load disposes the addon's registrations. Install and update run the same gate on the staged package before promotion.                                                                                                          |
| 2026-10-28 | First-party publishers (`kassis`, `kassis-corp`, empty) do not need `uiContentHash`. A client UI package signs it over `frontend/dist`. A missing or mismatched client hash is refused, and the UI route returns 404. The UI gate reuses a stat fingerprint cache.                                                                  |
| 2026-10-28 | Tool, evidence, test, and `frontend/dist/**` folders are outside `contentHash`. The server image builds `frontend/dist` after signing. Runtime UI is served only after a passing signature gate while the addon stays enabled and the content-hash fingerprint still matches. The catalog `contentHash` is the loader query string. |
| 2026-10-28 | Trust is the database plus the seeded file and optional `KASSIS_PUBLISHER_TRUST_FILE`. Revoked wins. Bank publishers are always strict, cannot use tier 1, and their id prefixes must start with the publisher id and a hyphen. A key or scope change is refused when no approval policy is published.                              |
