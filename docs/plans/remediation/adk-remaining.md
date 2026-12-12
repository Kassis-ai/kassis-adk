# ADK remainder in kassis-adk

**Status:** Open on 2026-12-09. Kassis finished the host-sdk export cut on this date. These rows still belong in this repository.

Kassis `packages/host-sdk` now depends on `@kassis/addon-api` at exact `0.3.0` and exports 201 names. The Kassis tracker is `docs/plans/remediation/adk-remaining.md` in the Kassis repo.

<!-- feature-tracker:start reviewed=2026-12-09 evidence=host-sdk-satisfies-gaps-and-kit-main -->

| **Feature Name** | **Description** | **Status** | **Work Involved / Complexity** | **Dependencies** |
| ---------------- | --------------- | ---------- | ------------------------------ | ---------------- |
| P06 Host interface review | Joe reviews `packages/addon-api/etc/addon-api.api.md` and the 32 host symbols that are not assignable to the published interfaces. | 🟡 In Progress | About 1 hour for the report, plus a decision on the mismatch list below. A kit change needs a release. Kassis did not rewrite host method signatures. | [addon-api report](../../../packages/addon-api/etc/addon-api.api.md) |
| P17 Client journey in kit CI | Every kit merge scaffolds a tier 2 addon from `next` and installs it in the devhost image. | 🟡 In Progress | Clean-room code is on kit main and stops when `ghcr.io/kassis-ai/kassis-devhost:latest` cannot be pulled. Still needs the public image, `KASSIS_LAB_TOKEN`, and host `KASSIS_LAB_PUBLISHER_PUBLIC_KEY` plus `KASSIS_LAB_PUBLISHER_ID`. | Kassis P22 |
| P10 Kit nightly conformance | Kit nightly runs host conformance and the reference addon against the devhost image. | 🟡 In Progress | The harness is in `@kassis/addon-testkit`. The nightly job waits on the public image and on Actions minutes. | P17, P22 in Kassis, P29 |
| P01 Deprecate old kit versions | `npm deprecate` the old `@kassis/adk-protocol` and `@kassis/mcp-contract` versions. | 🟡 In Progress | `adk-protocol` `0.1.1` and `0.2.0`, and `mcp-contract` `0.1.1`, have no deprecate message. Skip `mcp-contract@0.2.0`; the registry has no such version. | None |
| P27 Kit licence counsel review | Counsel confirms the customer-use wording already shipped in the kit packages. | 🟡 In Progress | `LICENSE` inside `addon-api@0.3.0` says a Kassis licensee may build and deploy addons. Counsel review is not recorded. A wording change is a new kit release. | None |
| P29 Kit Actions minutes | kassis-adk CI runs for a full month without a minutes block. | 🟡 In Progress | No self-hosted runner is registered and `CI_SELF_HOSTED` is unset. Either register the laptop runner or set an Actions budget. | None |

<!-- feature-tracker:end -->

## Before and after (ROI)

Before values counted on 2026-12-09 from kit main and the published `0.3.0` packages.

<!-- roi-table:start reviewed=2026-12-09 -->

| **Area** | **Before** | **After** | **Change** | **Basis** | **Phases** |
| -------- | ---------- | --------- | ---------- | --------- | ---------- |
| Lines of code removed | 0 | 0 | No change (these rows do not delete kit code until a review changes an interface) | Counted | None |
| Lines of code added | 0 | 0 | No change (no kit source edit in this handoff) | Counted | None |
| Host symbols not assignable to addon-api 0.3.0 | 32 | 0 | 32 symbols | Counted / Target | P06 |
| Old kit versions with a deprecate message | 0 for `adk-protocol` `0.1.1` and `0.2.0`, and for `mcp-contract` `0.1.1` | Those versions deprecated | Deprecate messages added | Counted / Target | P01 |
| Devhost anonymous pull | 401 on `ghcr.io/kassis-ai/kassis-devhost:latest` | 1 public pull of `latest` | 401 to a public pull | Measured / Target | P17 |
| Cost | 0 | 6 open rows: about 1 hour of review, plus deprecate, counsel, the image wait, and a month of CI | 6 rows | Counted / Estimated | All |

<!-- roi-table:end -->

## P06 mismatches

Checked on 2026-12-09 by `satisfies` in Kassis `packages/host-sdk/src/contractChecks.ts` and `contractUiChecks.ts` against `@kassis/addon-api@0.3.0`. These host values are not assignable. The other public host symbols are.

`addonWidgetRegistry`, `Party`, `Entity`, `EntityRegistry`, `useEntityTypes`, `useEntityTemplates`, `FlagManager`, `Case`, `CaseChatWidget`, `CaseInfoFieldRow`, `useOwnerEmails`, `registerEchoDiffRenderer`, `useEchoDiff`, `GraphRiskBadge`, `questionnaireApi`, `extractDataObject`, `extractEnvelopeData`, `useApprovalInbox`, `CardSelect`, `ShadowMark`, `AlertDialog`, `Dialog`, `DropdownMenu`, `DropdownMenuCheckboxItem`, `DropdownMenuItem`, `HoverCard`, `Popover`, `Select`, `Tooltip`, `TooltipProvider`, `SettingRow`, `useToast`.

Representative gaps:

- `Party.listPage` takes an optional sort string on the host and an optional page number on the interface.
- `Entity` and `EntityRegistry` records on the host do not require `id` the way the interface does.
- `useEntityTypes` and `useEntityTemplates` return a different `error` shape.
- `FlagManager`, `CaseChatWidget`, `CaseInfoFieldRow`, `CardSelect`, `ShadowMark`, and `SettingRow` props are narrower or named differently on the host.
- `useOwnerEmails`, `useEchoDiff`, `useApprovalInbox`, and `useToast` return shapes the interface does not describe.
- `AlertDialog`, `Dialog`, `DropdownMenu`, `HoverCard`, `Popover`, `Select`, `Tooltip`, and `TooltipProvider` are React 19 components. Their return type includes `Promise<ReactNode>`, which the published `HostComponent` type does not accept.

## What each row still takes

**P06.** Read `packages/addon-api/etc/addon-api.api.md`. Decide whether each mismatch above is a kit correction or a later host change. Do not treat the Kassis host signatures as already wrong.

**P17.** On kit main, the clean room installs the CLI from `next`, scaffolds a tier 2 addon, and stops when the devhost image cannot be pulled. It starts moving again after Kassis publishes a public `ghcr.io/kassis-ai/kassis-devhost:latest`.

**P10.** Kit nightly against that image. It also needs `KASSIS_LAB_TOKEN` and the lab publisher env on the host.

**P01.** `npm deprecate` for `@kassis/adk-protocol@0.1.1`, `@kassis/adk-protocol@0.2.0`, and `@kassis/mcp-contract@0.1.1`.

**P27.** Counsel reads the `LICENSE` shipped in `@kassis/addon-api@0.3.0`.

**P29.** Register the laptop runner and set `CI_SELF_HOSTED=true`, or set an Actions budget. Done when this repo's CI runs a full month without a minutes block.
