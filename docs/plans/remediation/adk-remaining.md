# ADK remaining work in Kassis-adk

<!-- feature-tracker:start reviewed=2026-12-18 evidence=host-types-and-preview-2026-12-18 -->

| **Feature Name** | **Description** | **Status** | **Work Involved / Complexity** | **Dependencies** |
| ---------------- | --------------- | ---------- | ------------------------------ | ---------------- |
| P06 Host interface review | Joe reviews the API report and reconciles the December 9 mismatch list. | 🟡 In Progress | All 32 reproduced on both npm builds. Eight pass with proposed React 19 declarations. Review the report and resolve the other 24. | [API report](../../../packages/addon-api/etc/addon-api.api.md) · [kassis](https://github.com/Kassis-ai/kassis/blob/main/docs/plans/remediation/adk-remaining.md) P07 checks |
| P17 Local package checks | Build and exercise the CLI from checkout tarballs and the air-gap bundle. | 🟢 Completed | Both paths passed on December 18 with the public preview available. | [Clean room](../../../scripts/adk-clean-room.mjs) · [Run](https://github.com/Kassis-ai/kassis-adk/actions/runs/50189323625) |
| P17 Published client journey | Exercise the published `next` CLI and a tier 2 addon on a running host after each kit merge. | 🟢 Completed | The [published CLI run](https://github.com/Kassis-ai/kassis-adk/actions/runs/50189323274/job/154790826261) verified `0.4.0-next-9eb4dfab33d7` against the public image on December 18. Kassis P18 can start. | [kassis](https://github.com/Kassis-ai/kassis/blob/main/docs/plans/remediation/adk-remaining.md) P22 · [Journey](../../../scripts/adk-clean-room-journey.mjs) · [Release](../../../.github/workflows/release.yml) |
| P10 Nightly host conformance | Exercise the full private Kassis lab. | 🟡 In Progress | Configure the HTTPS lab URL and token. Record live conformance with the installed reference addon. | [Nightly workflow](../../../.github/workflows/adk-clean-room.yml) · [Kassis P10](https://github.com/Kassis-ai/kassis/blob/main/docs/plans/remediation/adk-remaining.md) |
| P01 Old kit versions | Deprecate the three published legacy versions at npm. | 🟡 In Progress | Apply and verify three deprecation messages. All three were still active on December 18. | [Maintainer guide](../../developer/technical/adk/maintainers.md) · npm publisher access |
| P27 Kit licence review | Obtain counsel review of the customer-use wording shipped in `addon-api@0.3.0`. | 🟡 In Progress | Record the decision. Release updated packages if the wording changes. | Counsel · Published package `LICENSE` |
| P29 Kit Actions capacity | Verify one month of kit CI without a minutes block. | 🟡 In Progress | A [November 19 kit run](https://github.com/Kassis-ai/kassis-adk/actions/runs/44491635455) was blocked by billing. December 18 hosted runs executed. Verify a full month without a block. | [Workflow](../../../.github/workflows/adk-clean-room.yml) · Separate from [kassis](https://github.com/Kassis-ai/kassis/blob/main/docs/plans/remediation/adk-remaining.md) P29 |

<!-- feature-tracker:end -->

## Before and after (ROI)

<!-- roi-table:start reviewed=2026-12-18 -->

| **Area** | **Before** | **After** | **Change** | **Basis** | **Phases** |
| -------- | ---------- | --------- | --------- | --------- | ---------- |
| Lines of code removed | 0 | 10 lines in CLI and API source | 2 source files | Counted | P06, P17 |
| Lines of code added | 0 | 12 lines in CLI and API source | 2 source files | Counted | P06, P17 |
| Host symbols failing the interface check | 32 on December 9 | 32 on both npm builds, 24 with local declarations | 8 resolved locally, 24 pending | Measured | P06 |
| Old kit versions with a deprecate message | 0 of 3 | 0 of 3 on December 18 | 3 still needed | Counted | P01 |
| Devhost anonymous pull | 401 on December 8 | 2 anonymous tag pulls per build and 1 CLI auto-pull | 5 successful checks | Measured | P17, P10 |
| Cost | 6 open kit phases | 5 open kit phases including 2 shared with Kassis | About 1 hour for API review plus 1 month of CI observation | Counted / Estimated | All |

<!-- roi-table:end -->

## Handoff on 2026-12-18

[kassis](https://github.com/Kassis-ai/kassis/blob/main/docs/plans/remediation/adk-remaining.md) owns the public image (P22), host-side lab (P10), manual acceptance (P18) and former host token (P19). The two repositories track P10 and P29 separately for execution and count each once across the plans.

**P06.** Kassis pins `0.4.0-next-bcf19170832d`. npm `latest` for addon-api is `0.3.0` and `next` is `0.4.0-next-9eb4dfab33d7`. Using Kassis’s frontend TypeScript configuration and `satisfies typeof Host.<name>`, all 32 values listed below failed against both published builds. The following assignments are proposed for review. Joe reviews the [API report](../../../packages/addon-api/etc/addon-api.api.md) before release. Recheck the accepted signatures in Kassis after the kit is published.

| First owner | Symbols | Finding |
| --- | --- | --- |
| Kit, proposed fix | `AlertDialog`, `Dialog`, `DropdownMenu`, `HoverCard`, `Popover`, `Select`, `Tooltip`, `TooltipProvider` | React 19 function component declarations pass all eight checks locally with the same props. |
| Kit | `DropdownMenuCheckboxItem`, `DropdownMenuItem` | Reconcile native selection events with the declared React handlers. |
| Kit | `FlagManager`, `CaseChatWidget`, `CaseInfoFieldRow`, `GraphRiskBadge`, `ShadowMark`, `SettingRow` | Review required props, names and allowed values. |
| Kit | `useEntityTypes`, `useEntityTemplates`, `useOwnerEmails`, `useEchoDiff`, `useApprovalInbox`, `useToast`, `registerEchoDiffRenderer` | Review hook options, errors, result shapes and renderer input. |
| Kassis after kit review | `Party`, `Entity`, `EntityRegistry`, `questionnaireApi`, `CardSelect` | Assess adapters for pagination, record identity, domain values and readonly options. |
| Kassis after kit review | `addonWidgetRegistry`, `Case`, `extractDataObject`, `extractEnvelopeData` | Verify returned records and JSON boundaries before adapting the host. |

**P17.** [Online setup](../../../scripts/adk-clean-room.mjs) uses `packPublicPackages` and `installLocalTarballs`. The [published journey](../../../scripts/adk-published-journey.mjs) checks the npm `next` CLI against the release commit. On December 18, anonymous pulls of `latest` and `sha-ac933c521e47` from `ghcr.io/kassis-ai/kassis-devhost` matched `sha256:6a80fce3a659a9dfe561e0c1c3e80d9b6e82c17da09ae540840e54d5ffecc317`. Published CLI `0.4.0-next-58a6714c426e` fetched the missing default image. The [published CLI run](https://github.com/Kassis-ai/kassis-adk/actions/runs/50189323274/job/154790826261) used `0.4.0-next-9eb4dfab33d7` and verified addon health, UI modules and MCP ping against that digest. The subsequent Kassis main build moved `latest` to `sha256:92000e0adc14dbea47dd342e2ec1c0cc4dce73d54a0da8287a21120aa3103db0` (also `sha-7d0ec55fe450`). Both tags passed anonymous pulls and the same npm CLI passed against this build.

**P10.** The [December 17 nightly](https://github.com/Kassis-ai/kassis-adk/actions/runs/50046165566) skipped its live checks. The public preview has no production catalog, permissions or persistent database. Configure `KASSIS_LAB_URL` and `KASSIS_LAB_TOKEN` for the private test stack with `acme-swift-approval` installed. Never send lab credentials to the public preview.

**P01.** The December 18 registry check found no deprecation messages and the local npm account check returned 401. Deprecate `@kassis/adk-protocol@0.1.1`, `@kassis/adk-protocol@0.2.0` and `@kassis/mcp-contract@0.1.1`. Skip `@kassis/mcp-contract@0.2.0`, which was never published. Verify the registry messages independently of the former Kassis token revocation.

## Historical evidence from December 9, 2026

Kassis reduced its host SDK allowlist from 217 to 201 names. The following comparison applies to the original `0.3.0` checks only.

### P06 mismatches

Checked on 2026-12-09 by `satisfies` in Kassis `packages/host-sdk/src/contractChecks.ts` and `contractUiChecks.ts` against `@kassis/addon-api@0.3.0`. These host values are not assignable. The other public host symbols are.

`addonWidgetRegistry`, `Party`, `Entity`, `EntityRegistry`, `useEntityTypes`, `useEntityTemplates`, `FlagManager`, `Case`, `CaseChatWidget`, `CaseInfoFieldRow`, `useOwnerEmails`, `registerEchoDiffRenderer`, `useEchoDiff`, `GraphRiskBadge`, `questionnaireApi`, `extractDataObject`, `extractEnvelopeData`, `useApprovalInbox`, `CardSelect`, `ShadowMark`, `AlertDialog`, `Dialog`, `DropdownMenu`, `DropdownMenuCheckboxItem`, `DropdownMenuItem`, `HoverCard`, `Popover`, `Select`, `Tooltip`, `TooltipProvider`, `SettingRow`, `useToast`.

Representative gaps:

- `Party.listPage` takes an optional sort string on the host and an optional page number on the interface.
- `Entity` and `EntityRegistry` records on the host do not require `id` the way the interface does.
- `useEntityTypes` and `useEntityTemplates` return a different `error` shape.
- `FlagManager`, `CaseChatWidget`, `CaseInfoFieldRow`, `CardSelect`, `ShadowMark`, and `SettingRow` props are narrower or named differently on the host.
- `useOwnerEmails`, `useEchoDiff`, `useApprovalInbox`, and `useToast` return shapes the interface does not describe.
- `AlertDialog`, `Dialog`, `DropdownMenu`, `HoverCard`, `Popover`, `Select`, `Tooltip`, and `TooltipProvider` are React 19 components. Their return type includes `Promise<ReactNode>`, which the published `HostComponent` type does not accept.
