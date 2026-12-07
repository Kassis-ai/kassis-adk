# ADK UI

An end user does most of the work for one addon on one page. They plug in an agent. The page calls the ADK packages that already exist. The code for this UI belongs in kassis-adk.

<!-- feature-tracker:start reviewed=2026-12-08 evidence=source-read -->

| **Feature Name** | **Description** | **Status** | **Work Involved / Complexity** | **Dependencies** |
| ---------------- | --------------- | ---------- | ------------------------------ | ---------------- |
| U0 Package commands | `@kassis/adk-core` 0.1.1 already exports plan, requirements, scaffold, check, conformance, test, sign, package, and deploy. | 🟢 Completed | Delivered in kassis-adk. No upload page and no agent session. | [Kit closure](../../completed/adk/ADK-kit-extraction.md) |
| U2 Instance catalog | `GET /api/v1/adk/version` returns `hostApi`. `GET /api/v1/adk/catalog` returns facades, capabilities, events, slots, deep links, sources, and reserved namespaces. | 🟡 In Progress | Host follow-on. Examples, Studio and Weave targets, and `adk.read` are still missing. Not in the UI build order. | [Catalog](../../../../server/features/platform/routes/adkCatalog.ts); [Version](../../../../server/features/platform/routes/adkVersion.ts) |
| B1 Text intake | One local page drops markdown and text BRDs for one addon and confirms their order. | 🔴 Not Started | `kassis-addon ui` writes `brd/` and `brd/order.json`. Ask for the addon id and publisher. | U0 |
| B2 Office documents | The same drop accepts pdf and docx. | 🔴 Not Started | Extract text or stop with the file marked unreadable. Same order check as B1. | B1 |
| B3 Agent plug | The end user connects their agent on the page. The session is given the BRD and feature skills. | 🔴 Not Started | Endpoint and key stay outside the addon folder. Same skill text `rules` already writes for Cursor, Claude, and Copilot. | B1 |
| B4 Requirement plan | The agent asks the skill's questions, then writes `REQUIREMENTS.md` and `PLAN.md`. The end user answers and accepts the plan. | 🔴 Not Started | Use the five package rungs. `plan` must pass. Do not invent a second gap file. | B2; B3 |
| B5 Green check | The agent scaffolds only the rows that need code, then runs the package checks. | 🔴 Not Started | The page shows the package result. A plan with no code rows does not scaffold. | B4 |
| B6 Ship | The end user sends a green addon to an instance. | 🔴 Not Started | One button calls the existing sign and deploy commands. The agent cannot call them. | B5 |

<!-- feature-tracker:end -->

## Before and after (ROI)

Counted on 2026-12-08. `@kassis/adk-core` 0.1.1 is the kit this plan starts from. The Workbench design was a document only.

<!-- roi-table:start reviewed=2026-12-08 -->

| **Area** | **Before** | **After** | **Change** | **Basis** | **Phases** |
| -------- | ---------- | --------- | ---------- | --------- | ---------- |
| Lines of code removed | 0 | 0 | No change (no Workbench code in the repo) | Counted | None |
| Lines of code added | 0 UI modules | 4 modules in kassis-adk: page, order check, agent session, command runner | 4 modules | Counted / Target | B1, B2, B3, B5 |
| Screens | 0 | 1 local page | 1 page | Counted / Target | B1, B4, B5, B6 |
| User steps | 0 | 7: plug in the agent, drop, confirm order, answer the agent's questions, accept the plan, read the check, click Ship | 7 steps | Counted / Target | B1, B3, B4, B5, B6 |
| AI calls from Kassis | 0 | 0 | No change (the plugged-in agent uses the client's model) | Counted / Target | B3, B4, B5 |
| Cost | 0 | 6 phases, about 8 agent days, 0.5 day of checks | 6 phases | Counted / Estimated | B1, B2, B3, B4, B5, B6 |

<!-- roi-table:end -->

The archived Workbench is [adk-workbench.md](../../../archive/adk-workbench.md). This page does not bring those screens back.

## Where the code goes

The UI is part of the ADK packages in [kassis-adk](https://github.com/Kassis-ai/kassis-adk). It is not a separate product and it does not live in this host repo.

| Piece | Package | Why |
| ----- | ------- | --- |
| Order check, and the two skills on `addon-coding-agent` | `@kassis/adk-core` | The page and `rules` call one implementation. The profile file is already here. |
| The page and its loopback server | `@kassis/adk-ui` (new) | Keeps React out of the command package. |
| `kassis-addon ui` | `@kassis/addon-cli` | The bin the client already installs. It starts `@kassis/adk-ui` and calls `@kassis/adk-core`. |

`@kassis/adk-core` stays commands and results. The page does not reimplement plan, scaffold, check, sign, or deploy. All three packages ship in the existing `adk/v*` release. This host repo changes only if U2, the instance catalog, is picked up later.

---

## Build order

B1 and B3 can be built together. B4 waits until a real BRD can be read (B2) and the agent is connected (B3). B5 waits until the plan command passes. B6 waits until the check is green.

| Step | Done when |
| ---- | --------- |
| B1 | Two markdown files get a confirmed `brd/order.json`, or the check stops with a named reason. |
| B2 | A pdf or docx joins that same check. An unreadable file stops the check. |
| B3 | The session can call `find_core_feature` and `get_facade`, and its instructions include the BRD and feature skills. |
| B4 | `plan` exits ok. Every `FR-` and `NFR-` row has one allowed rung. |
| B5 | `check`, `conformance`, `test`, and `requirements` exit ok, or the plan has no code rows and nothing was scaffolded. |
| B6 | Ship calls `sign` and `deploy`. The agent session has no such action. |

## 1. Who does the work

The end user stays on the page. They choose and accept. The agent drafts. The packages decide whether the draft is valid.

| Who | Does |
| --- | ---- |
| End user | Plugs in an agent, names the addon, drops the BRDs, confirms order, answers the agent's questions, accepts the plan, reads the check, clicks Ship. |
| Plugged-in agent | Follows the skills, asks when a BRD is silent, fills `REQUIREMENTS.md` and `PLAN.md`, then calls scaffold and the checks for the code rows. |
| ADK packages | Order is local. Plan, requirements, scaffold, check, conformance, test, sign, package, and deploy are the 0.1.1 commands. |

Opening the same folder in Cursor uses the same files. The end user does not have to.

```mermaid
flowchart LR
  user["End user"] --> page["ADK UI"]
  page --> agent["Plugged-in agent"]
  agent --> pkgs["ADK packages"]
  pkgs --> page
```

## 2. What is already true

Reviewed in `@kassis/adk-core` 0.1.1 on 2026-12-08.

- `plan` reads `REQUIREMENTS.md` and `PLAN.md`. It writes `.kassis/evidence/requirement-mapping.json`. A requirement row is `| FR-1 | M |` or `| NFR-1 | S |` (`M`, `S`, or `C`). A plan row is `| FR-1 | facade |`. The rungs are `configuration`, `extension-point`, `facade`, `own-code`, and `gap`. Missing files, an unknown rung, a duplicate, or an unmapped id fail the command (`KADK-718`, `KADK-720`, `KADK-721`, `KADK-722`).
- `requirements` requires every Must id to appear under `test/` or in `GAPS.md` (`KADK-719`).
- Scaffold, check, conformance, test, sign, package, and deploy are exported. Deploy reads `KASSIS_ADK_TOKEN`.
- Offline MCP tools include `list_facades`, `get_facade`, `list_extension_points`, `list_events`, `get_event_schema`, `get_tier_matrix`, `list_guardrails`, `get_guardrail`, `search_docs`, `get_example`, `find_core_feature`, `validate_manifest`, `run_checks`, `explain_error`, and `scaffold`. `find_core_feature` has 17 needs.
- The coding profile `addon-coding-agent` version 2 already says to pick the lowest rung. It has guardrails and no skills. `rules` already writes a profile's `skills` into `AGENTS.md`, `.cursor/rules/adk-guardrails.mdc`, `.claude/CLAUDE.md`, and `.github/copilot-instructions.md`.
- The instance catalog remains the thinner live list: [adkCatalog.ts](../../../../server/features/platform/services/adkCatalog.ts), mounted in [adk.ts](../../../../server/bootstrap/routers/adk.ts). The agent uses the offline tools first. U2 is not a step in the build order.

## 3. The page

`kassis-addon ui [dir]` serves one page on `127.0.0.1`. It has the agent plug, the drop zone, the plan, and the package result. It reads and writes only the opened project. The first fields are the addon id and the publisher. Tier for a client addon is 2.

The plug is the client's agent endpoint and key. The key is kept outside the addon folder. Kassis does not host a model.

When the session starts, the page loads the pinned profile skills as the agent's instructions. That text is the same text `rules` writes for an IDE. The page does not keep a second copy.

Two skills ship on the profile:

| Skill | What it tells the agent |
| ----- | ----------------------- |
| `adk.brd-questions` | Read `brd/order.json` and the documents in that order. Where a BRD is silent, ask the end user on the page and wait. Do not invent a Must. |
| `adk.identify-feature` | Turn each surviving behavior into one `FR-` or `NFR-` row. Call `find_core_feature` and `get_facade` before choosing a rung. Do not scaffold in this skill. |

`adk.brd-questions` asks only what the documents do not already answer:

- Who does this, and which existing permission do they have?
- Is this a new screen, or a change to a party, case, or document that already exists?
- Where does the data live today?
- Is there an outside system, and what is its host?
- What is the failure or rejection path?
- Is this Must, Should, or Could?
- Does a later document in the order replace this sentence?

The page shows each question beside the passage that prompted it, and keeps the answer. `adk.identify-feature` then splits a sentence that needs two rungs, uses a packaged need as `configuration`, `extension-point`, or `facade`, uses `own-code` only when the tools do not cover a table, screen, host, or job, and writes `gap` plus a `GAPS.md` line when it is still impossible.

## 4. Upload and order

`brd/` stores the files unchanged. `brd/order.json` stores the confirmed order. The agent reads that order and no other.

Accepted types start as `.md` and `.txt` (B1), then `.pdf` and `.docx` (B2). A file whose text cannot be extracted stays unreadable and the check stops.

Signals, first match wins:

1. A line that says this document supersedes or replaces another id.
2. A version on the title or in the file name.
3. A date on the title or in the file name.
4. The file name.

The base is the document nothing else supersedes. Amendments follow by version, then by date. The end user can reorder before confirming.

The check does not confirm an order when there is no single base, an amendment names a missing document, two files share a version, the dates run backwards along a supersede chain, or a file is unreadable.

A later document replaces an earlier requirement. The surviving text is what goes into `REQUIREMENTS.md`. The replaced text is not given its own `FR-` id.

## 5. Plan, then build

The agent turns the ordered BRDs into the two files the package already audits.

| Rung | When the agent uses it |
| ---- | ---------------------- |
| configuration | Studio, Weave, a rule, or a prompt already does this. |
| extension-point | An existing contribution point does this. |
| facade | An existing facade does this. The addon calls it. |
| own-code | The addon has to own a table, a screen, an external call, or a job. |
| gap | The ADK cannot do this. The row also goes in `GAPS.md`. |

`find_core_feature` and `get_facade` are the lookup. A packaged need becomes `facade`, `extension-point`, or `configuration`. A vendor API with no facade is `own-code`, and the plan names the egress host. The end user can change a rung and ask the agent to rewrite the files. Accept is what allows B5.

```text
REQUIREMENTS.md
| FR-1 | M | Open a case when the score is under 40 |
| FR-2 | M | Compliance approves before close |
| FR-3 | M | Call VendorScore and store the score |
| FR-4 | M | Notify the owner in Kassis |

PLAN.md
| FR-1 | facade |
| FR-2 | facade |
| FR-3 | own-code |
| FR-4 | facade |
```

After accept, the agent calls `scaffold` for `extension-point`, `facade`, and `own-code` rows, then `check`, `conformance`, and `test`. Must rows are mentioned from a test or from `GAPS.md`, so `requirements` can pass. The page shows that output.

A plan whose rows are only `configuration` and `gap` stops before scaffold. The page lists those rows and does not create addon source.

The diff is visible on the page. The end user accepts the plan and the package result. They do not approve each source file.

## 6. Ship

Ship stays disabled until B5 is green. The click runs `sign`, then `deploy`, with the publisher key and `KASSIS_ADK_TOKEN`. The agent session cannot run either command.

## 7. Acceptance

1. An end user plugs in an agent, drops two markdown BRDs, and confirms the order without using a terminal.
2. An amendment that names a missing BRD stops the check and names the missing id.
3. A pdf with no extracted text stays unreadable and blocks confirm.
4. Where the BRDs are silent, the agent asks one of the skill questions and waits for an answer on the page before it writes a Must row.
5. The resulting `PLAN.md` uses only the five rungs, and `plan` exits ok. "Ask for approval" is `facade`. A vendor HTTP API is `own-code`.
6. Before accept, the project has no addon source. After accept, a code row produces a scaffold and a package result on the page. A configuration-only plan produces neither.
7. Ship does not run from the agent. It runs from the end user's click after the check is green.

## 8. Decisions

| Id | Decision | Recommendation |
| -- | -------- | -------------- |
| D-B1 | Where the end user works | This page, with the agent plugged in. |
| D-B2 | Which files count | `REQUIREMENTS.md`, `PLAN.md`, and `GAPS.md`. `brd/` keeps the source documents and the order. |
| D-B3 | What the end user accepts | The plan, then the package result. |
| D-B4 | What may scaffold or ship | Package commands. The agent may scaffold and check. Sign and deploy are the Ship button. |
| D-B5 | Where the agent learns the BRD questions and the rungs | Skills on the pinned profile in `@kassis/adk-core`. The page and `rules` load that one text. |
| D-B6 | Where the UI code lives | kassis-adk. New `@kassis/adk-ui`, started by `@kassis/addon-cli`, calling `@kassis/adk-core`. |

## 9. Archived

U1 Workbench MVP, U3 preview, U4 Workbench installers, U5 built-in assistant, and U6 in-instance builder stay in [adk-workbench.md](../../../archive/adk-workbench.md).
