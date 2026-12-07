# Publishing @kassis packages to npm

This guide is for maintainers who publish the kit from **kassis-adk**. The release workflow publishes the changesets **fixed** group. The local command does the same group, in dependency order, instead of a separate `npm publish` for each package.

The publisher script reads that group from `.changeset/config.json`, orders packages by workspace dependencies, runs `npm run build`, `npm run test`, and `npm run gate`, then publishes anything whose `name@version` is not already on npm. It also runs publint and are-the-types-wrong before it publishes.

## 1. Create a granular npm token (bypass 2FA)

1. Sign in at [npmjs.com](https://www.npmjs.com/).
2. Avatar menu → **Access Tokens** → **Generate New Token** → **Granular Access Token**.
3. **Token name:** something like `kassis-adk publish`.
4. **Expiration:** pick a date; rotate before it expires.
5. **Packages and scopes:** choose **Select packages and scopes**, add the `@kassis` scope (or each of the six packages).
6. **Permissions:** **Read and write**.
7. Turn on **Bypass two-factor authentication (2FA)** for publish (required for non-interactive publish).
8. Generate and copy the token once (`npm_…`). npm does not show it again.

Revoke old tokens under **Access Tokens** when you rotate or when someone no longer needs publish access.

## 2. Set the token for one session (Windows PowerShell)

Do **not** save the token in the repo, in `.npmrc`, or in a file on disk.

```powershell
$env:NPM_TOKEN = "npm_xxxxxxxx"
```

The script writes the token only to a short-lived file under the OS temp folder and passes it with `npm --userconfig`. The file is deleted when the script exits.

## 3. Dry run first

From the repository root:

```powershell
npm install
npm run publish:packages:dry
```

This runs build, test, and gate, then `npm publish --dry-run` and pack checks for each package. Nothing is uploaded.

## 4. Publish for real

```powershell
npm run publish:packages
```

Optional flags (Node, works on PowerShell too):

```powershell
node tools/release/publish-packages.mjs --only=@kassis/addon-sdk
node tools/release/publish-packages.mjs --tag=next
```

If you prefer OTP instead of a bypass token (one code for the whole run; codes expire in about 30 seconds):

```powershell
node tools/release/publish-packages.mjs --otp=123456
```

## 5. Release workflow

[`.github/workflows/release.yml`](../.github/workflows/release.yml) is the only publish path.

1. A push to `main` that is not a Version Packages commit opens a **Version Packages** pull request when changesets are waiting.
2. Merging that pull request runs the publish job. The job waits for the GitHub environment **`npm-publish`**. **Run workflow** on `release.yml` does the same publish job for the version already in the fixed group, and skips a version already on npm. That run does not open a version pull request and does not publish `next`.
3. The job builds the unpinned tree and runs the kit unit tests, then pins the addon template, signs coding profiles and the lab reference addon, builds the fixed group again, runs publint and are-the-types-wrong, packs the fixed group, signs the tarballs, `checksums.txt`, and the air-gap zip with `COSIGN_PRIVATE_KEY`, then publishes those exact tarballs.
4. npm's output is on the job log. A non-zero npm exit fails the job. After a zero exit the job runs `npm view` and retries for about three minutes, because the registry can lag. The stable publish fails if the version is still missing. The next channel prints a warning and continues, because npm publish already exited 0. A version already on npm is skipped.
5. It attaches the zip, its `.sha256`, and its `.sig` to the GitHub release `adk/vX.Y.Z`.

Publish uses npm Trusted Publishing. The workflow does not read an npm token. On npmjs.com, link each package in the fixed group to this repository and the workflow file `release.yml`. The `next` job sets no GitHub environment, so its trusted publisher must leave the environment name blank and allow `npm publish` and `npm dist-tag`. The publish job sets environment `npm-publish`, so that job needs a second trusted publisher whose environment name is `npm-publish`. The environment `npm-publish` must require a reviewer before the first merge of a Version Packages pull request.

`deploy/release/cosign.pub` is the public key for those release signatures. This workflow does not replace that file.

Provenance is added only when the repository is public and the runner is GitHub-hosted.

Every push to `main` also builds the fixed group and publishes a snapshot on the npm dist-tag `next`. That job does not move `latest`, does not set a GitHub environment, and does not wait for the `npm-publish` reviewer. The snapshot version looks like `0.2.0-next-<commit>`.

## 6. Local publish

`npm run publish:packages` is the workstation path. It still needs the granular token from section 1, or `--otp`. It is not the release path. Do not commit the token.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `NPM_TOKEN is not set` | Set `$env:NPM_TOKEN` or pass `--otp=…` |
| Gate fails | Fix locally with `npm run gate` before publish |
| Version already on npm | Safe to rerun; the script **skips** existing versions |
| OTP expired mid-run | Start again with a fresh code or use a bypass token |