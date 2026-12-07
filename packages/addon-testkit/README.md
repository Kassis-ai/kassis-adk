# @kassis/addon-testkit

Assertions a coding agent uses to prove an addon pack, and the host conformance CLI.

The published package includes the `acme-swift-approval` fixture directory under `dist/fixtures/acme-swift-approval`. When the kit release has `KIT_LAB_FIXTURE_PRIVATE_KEY`, it also includes:

| File | What it is |
| --- | --- |
| `dist/fixtures/acme-swift-approval.addon` | That fixture, signed with the lab-only publisher key |
| `dist/fixtures/lab-publisher.pub` | SPKI DER hex of that key |

The lab key is not the kit publisher key and it is not listed in `packages/addon-api/trust/publisher-trust.json`. The lab host trusts it through its own publisher trust file. Joe commits the public key later at `packages/addon-testkit/fixtures/lab-publisher.pub`. Until that file exists, the release writes the dist copy from the secret. See [Maintainers](../../docs/developer/technical/adk/maintainers.md).
