# First addon trial — calculator

**Status:** Draft
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-12-08

This is an internal record of the first time the local ADK page was used to build, ship, and open a real addon. The addon is **calculator**, publisher `kassis`, now version **0.1.2**, folder `C:\Users\Joe Assaf\Documents\Kassis Addons\calculator`. The page is `http://localhost/calculator`.

It is not a client guide. It names this checkout, the local Kassis site, and the mistakes in the path. Do not add it to the client docs index. [Open the local ADK page](../developer/technical/adk/ui-page.md) is the short start and stop page. This record is the long one: what worked, what failed, what we had to discover by hand, and what is still wrong after the page loads.

The working guide is [How to use the ADK page](#how-to-use-the-adk-page). The questions, the code the agent produced, and the fields a BRD template has to carry are in [Material for the BRD template](#material-for-the-brd-template). The sections between those two are the trial log.

## What we were proving

An end user, with an agent plugged into the local ADK page, should be able to go from a business document to a page inside Kassis. The planned steps were: name the addon, order the business documents, answer the agent, accept the plan once, run the checks, and ship. The agent must not sign or deploy. The publisher key stays outside the addon folder.

The business document asked for a new Kassis page, one permission to open it, basic arithmetic, no addon database, and no system outside Kassis. Case creation was discussed and then left unresolved. The page that shipped does the arithmetic. It does not look like a Kassis page, it is not in the sidebar, and the role editor shows a permission per requirement row.

## Where things stand

| Item | State |
| --- | --- |
| Local ADK page | Runs from this checkout. Start and stop are in [ui-page.md](../developer/technical/adk/ui-page.md). |
| Addon folder | `C:\Users\Joe Assaf\Documents\Kassis Addons\calculator` |
| Installed version | `0.1.2`, enabled |
| Address | `http://localhost/calculator` loads and calculates. `12 + 30` shows `42`. |
| Sidebar | No Calculator link. |
| Permissions in the role editor | `calculator.fr-01` through `calculator.fr-08`, plus `calculator.view`. |
| Look of the page | A short native form at the top of an empty main area. No card, no inner cards. |
| “Published” on the ADK page | Means the package was staged. Install happens after a second person approves **Addon deployment**. |

## What went well

- The local page can hold the business documents, the answers, the requirements, and the plan, and it can resume them.
- Saving a new addon id creates a real folder under the Settings path and runs `npm install` there.
- The agent can be configured once, in Settings, with a health check. It is not stored inside each addon.
- The addon list can show draft, published, and unpublished, and a draft can be deleted with a Kassis confirm dialog.
- Accepting the plan is one button. After it succeeds the button stays disabled and shows a green accepted mark.
- Package checks can be run again from the page. A failed check stays on screen until that rerun.
- Ship can sync the profile, fill blank attestation answers, write the SBOM, sign, certify, package, and deploy, when the page process is the current checkout and the publisher key path is sent with the ship request.
- A `kpk_` API key is accepted on deploy when it is sent as `x-kassis-api-key`.
- After the install is approved, a tier 2 package is enabled. The calculator page is served from `/addons-ui/calculator/` without rebuilding the Kassis frontend image.
- The publisher key file is written by `keys generate`. The user does not paste the private key into the addon.

## The path that actually works

These are the steps the page and the docs did not put in one place. Skip one and a later error looks unrelated.

1. Start the page from this checkout, not from the packed `kassis-addon` bin. The command is in [ui-page.md](../developer/technical/adk/ui-page.md). Leave that terminal open. Ctrl+C stops it. A new PowerShell window does not inherit variables from that window.
2. On **Settings**, set the addons folder. The default is `Documents\Kassis Addons`. Configure the agent there, save it, and run the health check. OpenAI Luna is the model id `gpt-6-luna`. There is no model id `gpt-6.2-luna`. Medium is a reasoning effort, not part of the model id. GPT-6 tool calls go to the Responses API. The saved agent file is `~\.kassis\adk-ui-agent.json`.
3. On **Create New Addon**, enter the addon id and save. That save creates the folder and installs the kit packages. The folder is not created by a separate button on Plan or Checks.
4. Drop the business documents, confirm their order, answer the business questions, accept the plan once, and run checks until every row is green.
5. Create the API key on the Kassis site, not in the ADK page. Sign in as an administrator, open `http://localhost/settings/mcp`, tick write access, create the key, and copy `KASSIS_PLUGIN_API_KEY` once. It looks like `kpk_` plus a token. It is not a JWT. There is no token file in this repo.
6. Stop the ADK page. In the **same** window, set `KASSIS_ADK_TOKEN` to that key, then start the page again. The page reads the variable from its own process. A placeholder such as `<the kpk_ key>` is not a key. It gets past the “token required” check and fails later.
7. **Instance URL** is `http://localhost` when `kassis-nginx` is publishing port 80. Do not run `kassis-addon dev` for this. That command wants a dev-host image that is not on this machine.
8. **Publisher key path** is the file `keys generate` already wrote, under `~\.kassis\keys\`. Point the ship form at that file. Do not copy the key into the addon folder.
9. Register the key: `keys register --instance http://localhost --publisher kassis --key <that path>`. A new key stays pending until a **different** administrator approves **Addon publisher key** at `http://localhost/Atelier#approvals`. The person who registered it cannot approve their own key.
10. Click **Ship** only after the checks are green, the instance URL is set, and the key path is set. Ship builds `calculator-<version>.addon` beside the addon folder, then uploads it. The line “Published to the instance” means the site answered **202** and staged the package. The addon is not installed yet.
11. A different administrator approves **Addon deployment** for that version. That request does not appear in the Approvals card on the home page. It appears on **My Plate** with the label `addon_deployment`. An API key cannot cast that vote. The vote has to come from a signed-in browser session of an eligible person.
12. After that approval is applied, open `http://localhost/calculator`. If the route was registered with no screen component, the slot says “This add-on could not be shown.” Enabling the addon before the approval creates the row returns `ADDON_NOT_FOUND`.

Restart the ADK page after kit code changes. The page process keeps the modules it loaded at start. The browser copy of `page.js` is sent with `cache-control: no-store`, so a refresh is enough for page script changes once the process itself is current.

## Issues found

Each issue is what a person hit, why it happened, what cleared it this time, and what is still unfinished.

### 1. The command on the PATH is the wrong program

`kassis-addon` is not on the PATH in this checkout. PowerShell will not run a program in the current directory unless the name starts with `.\`. The packed bin `packages/addon-cli/bin/kassis-addon.mjs` prefers `packages/addon-cli/lib/` and can omit `ui`, so it prints the command list and returns.

Use `node --experimental-strip-types tools/adk/kassis-addon.mjs` from the repository root. This is written in [ui-page.md](../developer/technical/adk/ui-page.md). The first attempts still used the bare name.

### 2. `kassis-addon dev` is not the local site

The local site is already `http://localhost` through `kassis-nginx` on port 80. `kassis-addon dev` looks for `ghcr.io/kassis-ai/kassis-devhost:latest`. That image is not on this machine, and the pull failed (`ADK-DEV-MISSING`). An older dev host recorded in `~\.kassis\devhost-state.json` was down.

The instance URL for this trial is `http://localhost`. Dev is a different product.

### 3. The API token was never a field, and the placeholders were used as the token

Deploy reads `KASSIS_ADK_TOKEN` from the environment of the page process. The ship form has instance URL and key path. It has no token box. People put the angle-bracket placeholders from the instructions into the variable. Those strings are non-empty, so the “token required” check passes, and the site then says the key is invalid.

The real key is created at `http://localhost/settings/mcp` with write access included, copied once from `KASSIS_PLUGIN_API_KEY`. A new terminal does not have the variable. The Docker secret of the same name, for the `mcp@local` plugin user, is a different key with a smaller scope. Deploy needs `system.admin` on the key and on the owner.

The page still cannot show the user where to click. The steps live in [ui-page.md](../developer/technical/adk/ui-page.md) only after this trial.

### 4. A `kpk_` key sent as a Bearer token is rejected

User API keys are `kpk_` plus a token. They are not JWTs. The global API-key middleware reads `x-kassis-api-key` or `x-kassis-apikey`. Sending the key as `Authorization: Bearer` makes the JWT check return **401** `Invalid or expired token`.

`instanceAuthHeaders` now sends `x-kassis-api-key` when the value starts with `kpk_`, and Bearer otherwise. The page process has to be restarted before that code is what deploy uses.

### 5. An empty token in a new window is a CORS failure

In production and staging, a request with no `Origin` is rejected unless a machine credential header is present. An empty `x-kassis-api-key` does not count. PowerShell then shows `AUTH_1003`. Set the token in that window, or call from the window that already has it.

### 6. The publisher key is a file, then a pending approval

`keys generate` prints the fingerprint, the public key, and the path, and it writes the private key under `~\.kassis\keys\`. Nothing else has to be saved by hand. `keys register` sends the public key to the instance.

A new key is `pending`. Pending keys do not verify packages. Deploy then returns **403** `Addon signing key is unknown` before register, and **403** `Addon signing key is pending` after register. The approver is a different administrator. The maker cannot approve their own work. The subject label is **Addon publisher key**. The publisher `kassis` is already seeded for tiers 1 and 2. Registering the key does not create the publisher.

### 7. “Published” means staged

Ship uploads the package. The deploy route returns **202**. The copy says the package is staged and is installed only after approval. The ADK page treats that success as “Published to the instance.”

The approval subject is **Addon deployment**, not the publisher key. Until it is applied, `addon_configurations` has no row. `POST /api/v1/addons/calculator/enable` then returns `ADDON_NOT_FOUND`. There is no Settings → Addons switch. Enable is that API, and it only works after the row exists.

On this host, a tier 2 install approval enables the addon when it is applied. An earlier reading of the install path left the first install disabled (`mode: keep`). The apply path used for `0.1.1` and `0.1.2` set `is_enabled` true. Confirm the row before telling someone to call enable.

### 8. The deployment approval is hidden from the Approvals card

The home Approvals card drops every request whose subject is `addon_deployment`. That filter is in `useApprovalInbox`. The card the user kept clicking held other work: an escalated screening review and an escalated document. Approving those shows “Approved. The change now takes effect.” and leaves the escalated rows in place, because those rows were not the calculator install.

The calculator install sat on **My Plate**, labeled `addon_deployment`, status pending. Only the eligible user (in this trial, a different admin from the maker) can vote. An API key is not a user session, so it cannot approve. After the vote, `apply_status` must become `applied`. A toast alone does not mean the addon row exists.

### 9. `/calculator` was “Page not found”, then “This add-on could not be shown”

Before the deployment was applied, the SPA had no route, so the address fell through to “This address is not available or may have moved.”

After install, the bundle exported a route at `/calculator` with no `component`. The host renders `<Component />`. That throws, and the addon slot shows “This add-on could not be shown.” The console line is `[addon-slot] calculator: …`.

The kit template `templates/kassis-addon/src/ui/index.ts` shipped that route with no component. A screen component is added only when someone scaffolds a named UI page or slot, and that scaffold writes a second path (`/<id>/<name>`), a nav entry, and locales. The root page from init never got those.

The template in this checkout now includes a home component, locale files, and a `registerAddonLocales` call. That change is not a release, and it does not restyle the page as a Kassis card.

### 10. The UI bundle called `React.createElement` without importing React

Vite’s default JSX compile for this addon emitted `React.createElement` and did not import `React`. The host provides `react` and `react/jsx-runtime` as browser externals. The addon vite config has to set `esbuild.jsx` to `automatic`, so the bundle imports `react/jsx-runtime`. The calculator config and the template config in this checkout do that. A bundle built the other way fails inside the same slot message as issue 9.

### 11. The translation check rejects raw words, and it also rejects `=>`

`KADK-726` scans `src/ui` for text between tags and for an import of `i18next`. Labels have to be `t('…')` keys in `src/ui/locales/en.json` and `fr.json`, registered with `registerAddonLocales`.

The same scan treats the `>` in an arrow function as the end of a tag. `onChange={(event) => setLeft(...)}` was reported as chrome. Named handlers cleared it. The scanner is still wrong for ordinary event handlers. Addon authors will hit it on the first real page.

### 12. React has to be declared even though the host provides it

The UI bundle leaves `react` and `react/jsx-runtime` external. Conformance still requires `react` in `dependencies`, or certify fails with `KADK-205`. `react-dom` and `@types/react` match what the UI scaffold adds. The template `package.json` in this checkout now lists them. The addon’s own `package.json` lists them too.

### 13. `node --test failed` with an empty reason

On Windows, spawning every command with `shell: true` makes `cmd.exe` split `C:\Program Files\nodejs\node.exe` at the space. The shell reports `'C:\Program' is not recognized`, and the page shows `node --test failed`.

`runProcess` now uses a shell only for `npm` and `npm.cmd`. Node itself is spawned directly. Calculator tests pass that way. The Checks screen keeps the previous failure until **Run checks** is clicked again. A green run hides that button.

`npm install` inside the addon folder is allowed. `npm install` at the kit root on Windows must not rewrite the kit lockfile. It drops optional platform packages.

### 14. Ship did not build the `.addon` file

Deploy looks for `<id>-<version>.addon` next to the addon folder. It does not zip the folder itself. The first ship signed and uploaded, and reported that no `.addon` file was found, because the running page only deployed.

`shipFromUser` in this checkout now prepares the package: sync, attest, fill null attestation outcomes with `not_applicable`, SBOM, sign, certify, package, then deploy. Certify must record exit 0 for every check, and its evidence `contentHash` must match the manifest. If certify’s build rewrites `dist/` or `frontend/dist/`, sign again and certify again before package.

The first certify failed on null attestation outcomes (`KADK-714`), then on `Cannot find package 'express'` because the addon `npm install` had not been run. After install, the server tests passed.

### 15. The ship request throws away the saved key path

The form saves `keyPath` through `/api/config`. `/api/ship` reads `body.key` and `body.instance`, and it writes those onto the saved state. A ship body of `{}` clears a key path that was just saved, then fails with `sign --key=<path> is required outside the Kassis repository`.

The working call sends both:

- `instance`: `http://localhost`
- `key`: the absolute path of the `.key` file

The key file must stay outside the addon folder.

### 16. Installing the same version again reuses the deployment row

`platform_addon_deployments` upserts on the idempotency key `<id>:<version>:install:default`. A second ship of `0.1.0` does not open a clean approval. The page fixes went out as `0.1.1` and then `0.1.2`. Each version needs its own **Addon deployment** approval. Editing files inside `addons-installed` does not work. The signature and content hash are checked on every UI request. A new screen means a new signed package.

### 17. Questions, acceptance, and checks were easy to misread

These were fixed in the page during the trial. They are listed because the first sessions taught the wrong lesson.

- Covered questions must stay hidden. Quoting the document title as if it were an answer was wrong. A passage has to be a real sentence.
- Questions are about the business and where the data comes from. Questions about Kassis permissions, screens, login, and the host are out of scope for the agent. The trial still produced those questions before the guard was in place. The user’s answers are what the requirements used.
- Follow-up questions nest under the parent. Answering one question must not add an empty answer box or a duplicate question.
- The waiting state sits on the answer button, not in a page banner.
- Acceptance happens once, on **Accept plan**. The agent must not ask the user to accept.
- “Nothing was scaffolded” happened when the plan’s row ranges were not parsed. The parser now expands ranges.
- The agent stopped after too many tool calls when each answer did not continue the turn. The answer loop now records the answer and continues.
- OpenAI tool-call ids have to be replayed from the raw response. Rebuilding them produced `400` errors that expected an `fc_` id.

### 18. Several addon folders with the same id

The catalog listed the same addon id more than once: an old empty folder, a temp idle folder, and `Documents\Kassis Addons\calculator`. The list now keeps one row per addon id, skips the idle directory, and prefers the folder under the Settings path. Deleting a draft removes that folder only. It must not delete the addons root.

The empty directory `C:\path\to\the-addon` is not the working addon. One saved answer was written back there from an older page process. The working copy is the Documents folder.

### 19. The page looked cached or unchanged

The HTML shell stays in memory until the process restarts. `page.js` is read from disk per request and is now `no-store`. People still saw **Create addon folder** on Plan and Checks, and an Accept button that did not change, because the process or the browser was on the previous build. Restart, then refresh.

### 20. Scanned PDFs

A text extractor returns nothing for a JPEG scan inside a PDF. The page extracts the image and runs Windows OCR. The file list has to be copied before the input is cleared, or the drop arrives empty.

### 21. The agent model id

`gpt-6.2-luna` is not a model id. Luna is `gpt-6-luna`. The GPT-6.2 ids in use here are `gpt-6.2-sol` and `gpt-6.2-astra`. A chat-completions URL on `api.openai.com` is rewritten to `/v1/responses` for the call and to `/models` for the health check. GPT-6 calls send `reasoning: { effort: 'medium' }`.

## What is still wrong on the calculator page

The arithmetic works. The page still fails the original request in three ways the user can see.

### No sidebar link

The address works because the bundle exports a router entry `{ path: '/calculator', component }`. The sidebar is a different registration.

In-repo addons such as party-management export `addonConfig` with `route`, `displayName`, `icon`, and `menuGroup`. The host builds a nav item when a registered addon has a route. The calculator bundle exports `routes` and `register`. `register` only loads locale JSON. The manifest `ui` block is `entryFile` and `runtimeLoad`. It has no `ui.contributions.nav`.

The kit writes a nav contribution only inside the UI page and UI slot scaffolds, as `section: 'addons'`, `href: /<id>/<name>`, permission `<id>.view`. Init of the root page does not write one. Nobody asked the agent for a menu label, a group, or an icon, and the agent did not add them from knowledge of Kassis.

### Eight permissions in the role editor

The user asked for one permission to open the page. The manifest also declares `calculator.fr-01` through `calculator.fr-08`. Those names are the requirement rows. The scaffold gives each code row its own server route and its own permission, and the display name is the permission id. Installing the package registers those permissions with the host, so the role editor lists them.

`calculator.view` is the permission on the page route. The eight `fr-*` permissions guard stub routes that return `{ ok: true }`. They are not roles a person should be assigned for “can open Calculator.” `calculator.fr-09` is also declared as a provided capability, with no screen.

A Kassis page permission should be one view permission unless the business document names distinct actions. Requirement ids are traceability, not a permission model.

### The page looks empty

The installed screen is a heading, three native fields, and the result. It sits at the top of the main area. The rest of the area is the empty page background. There is no page title bar, no outer card, and no inner cards. Party Management and the other Kassis tools are one outer card with inner cards. The ADK page itself was changed to that pattern. The generated addon was not.

Native `<input>` and `<select>` do not use the Kassis field, label, or card components. The translation check forces the words into locale files, which is correct, and it does not force the layout.

`12 + 30` shows `42`. The calculation is not the gap. The gap is that a new Kassis page was treated as an unstyled HTML fragment.

The plan still lists case review, a snapshot on a confirmed case, audit, and issue rules. Those were left as gaps because the business document did not name the case template or the rules, and the user asked for no addon database. They are not on the screen. The screen does not explain that they are absent. An empty-looking page is what a visitor sees.

## What the BRD, the agent, and the kit each have to carry

These three were all thin, in different places. Fixing only one of them still produces this page.

### The business document

The document said “new page”, “basic arithmetic”, and “one permission”. It did not say:

- which sidebar group the link belongs to, or the label and icon
- that the page is an outer card with inner cards, the same as Party Management
- which fields are on the card, and which card holds the result
- that one view permission is the whole permission model for release 1
- what, if anything, is shown for the case and rule work that was deferred

A display section in the BRD would have given the agent a picture to implement. It would not have taught the agent the Kassis visual system. The user should not have to specify padding, cards, and the sidebar in order to get a normal Kassis page.

### The agent

The plugged-in agent writes requirements and a plan from the document and the answers, then the kit scaffolds rows. The agent was not given a standing description of a Kassis page:

- a new page gets a sidebar entry in a named group
- the page uses the host card layout, host fields, and host buttons
- the default permission is `<id>.view` for opening the page
- extra permissions exist only when the document names a distinct action
- requirement ids stay in the plan and the tests, and they do not each become a role permission
- the root route exports a component, `addonConfig.route`, and `menuGroup`
- locale files hold the visible words
- the bundle uses the automatic JSX runtime and declares `react`

The skills that shipped with the profile talk about data, retention, decisions, and outside systems. They do not talk about the shell the user is looking at. The agent asked about permissions and screens early, which is the wrong direction: those answers are Kassis conventions, not facts the business owner should invent. Later, the guard refused platform questions. The conventions still have to come from the kit, or the agent has nothing to apply.

The profile the agent reads is the signed `addon-coding-agent` profile plus the two draft skills the UI loads for BRD questions. Teaching the agent the page shell means a skill change and, if the signed profile text changes, a new signature. The draft skill text is what the UI reads for those two skills. The signed JSON was not edited in this trial.

### The kit

Init creates a route and no screen, no nav entry, and no card. The UI scaffold can add a component, locales, a nav row, and React dependencies, and it was not what built the root calculator page. The scaffold’s nav row is still only a manifest contribution. The host sidebar for a runtime addon still needs the module to register a route and a menu group the way party-management does. A manifest `ui.contributions.nav` entry that nothing in the running shell reads will not put a link on the sidebar.

The translation scanner and the missing JSX setting punish the first hand-written page. The ship form and the Approvals card punish the first install. Those are kit and host gaps, independent of the BRD.

## Tricks that saved time

- Read `addon_configurations`, `platform_addon_state`, and `approval_requests` when the UI and the API disagree. `ADDON_NOT_FOUND` means there is no configuration row. `state = requested` means the package is waiting. `apply_status = applied` means the approval finished.
- `GET /api/v1/addons/enabled` needs a session. `GET /runtime-addons.json` is the frontend image’s built-in map and does not list an addon installed later. The live files are `/api/v1/addons/ui-catalog` and `/addons-ui/<id>/index.js`.
- The content hash ignores `.kassis/**`, tests, `node_modules`, and markdown. It includes `frontend/dist` and `sbom.json`. Sign after those change. Certify after sign. Package after certify is green.
- Windows: do not put `shell: true` on `node.exe` under `Program Files`. Do put it on `npm`.
- The ADK page and the Kassis site are different processes. Restarting one does not restart the other. Approving in the browser does not reload an addon module the browser already imported. A full load of `/calculator` picks up a new `contentHash`.
- Do not print API keys, the OpenAI key, or `kpk_` values into docs, commits, or command lines that get logged. The signing fingerprint is a public id. The private key file stays under `~\.kassis\keys\`.
- Do not edit `packages/addon-api/trust/publisher-trust.json` or `packages/addon-api/keys/addon_verification_public.key`.
- The kit must not import Kassis host code. Host behavior in this record was read from the Kassis checkout beside this repo. Fixes to the Approvals card, the sidebar, and the install approval belong in that checkout. Fixes to the template, the agent skill, and the ship form belong here.

## What to change next, without doing it here

This trial stopped at a working sum on a page that does not look like Kassis. The next product changes, in the order a new addon will feel them:

1. A new addon page from init includes a screen component, one `<id>.view` permission, a sidebar registration the running shell actually shows, and the Kassis card layout. Requirement rows do not each become a role permission.
2. The agent skill states that Kassis page contract, so a BRD that says “new page” gets it without the user describing cards and the sidebar. The BRD template gains an optional display section for anything that is not the default.
3. The ship screen explains the token, the key file, the pending key approval, and the difference between staged and installed. The deployment approval is visible to the person who is allowed to approve it.
4. The translation check stops treating `=>` as visible text. The UI build defaults to the automatic JSX runtime.
5. The calculator page, when those exist, is rebuilt as a card with inner cards and one sidebar link, on a new version, and approved again. The eight `fr-*` permissions are removed from the role catalog unless a later document names real actions.

## How to use the ADK page

This is the operating guide after a package can be deployed. It states what the user writes, what the agent decides, which configuration values exist, and what Unpublish, Set to draft, and Delete must do on the Kassis site and on the addon folder.

The page has three sections.

| Section | What it is for |
| --- | --- |
| Settings | The folder where new addons are created, and the agent. One agent for every addon. |
| Create New Addon | The wizard for one addon: name, documents, questions, plan, checks, ship. |
| Addons List | Every addon the page knows. Open one, unpublish it, set it back to draft, or delete a draft. |

**Create New Addon** clears the wizard: empty id, empty documents, empty answers, and the Addon step. The addon that was open stays in the list. A new folder is created only when a new id is saved.

The wizard steps are Addon, Documents, Questions, Plan, Checks, and Ship. The agent does not sign and does not deploy. The user accepts the plan once, on **Accept plan**, then runs checks, then presses **Ship**.

### Agent

#### How to connect

On **Settings**, fill three fields and save them. They are stored in `~\.kassis\adk-ui-agent.json`, not in the addon folder.

| Field | Value in this trial |
| --- | --- |
| Endpoint | `https://api.openai.com/v1/chat/completions` |
| Model | `gpt-6-luna` |
| Key | The OpenAI key for that endpoint |

Then **Check health**. A GPT-6 model is called with medium reasoning effort. The page rewrites an `api.openai.com` chat-completions URL to `/v1/responses` for the conversation and to `/models` for the health check. There is no model id `gpt-6.2-luna`. The GPT-6.2 ids are `gpt-6.2-sol` and `gpt-6.2-astra`.

The same agent is used for every addon. Changing it does not require a new addon folder.

#### Questions it must ask

The agent reads the ordered business documents first. A question is asked only when the documents do not already answer it. A follow-up is asked only when an answer is too vague to build from, and it sits under that question. The agent does not ask how Kassis login, screens, or permissions work.

| Id | Ask this when the document is silent | An answer is usable when |
| --- | --- | --- |
| data | Where does this data live today, and who owns it? | A system of record and an owner, or an explicit “nowhere yet”. |
| keep | What must be kept, for how long, and what is only temporary? | Each stored fact has a lifetime, or the user says nothing is stored. |
| decision | What can a person reject, and what happens to the business result? | The reject action and the result of rejecting are named, or the user says there is no reject step. |
| outside | Which system outside Kassis sends or receives this data? | “No outside system”, or a system name and host. “Authenticated via Kassis” means Kassis login, not an outside host. |
| screen | What is the sidebar label, and which sidebar section does the page sit under? | A label and a section, such as Operations. |
| display | What does the user see on the page, field by field? | The cards, the fields, and what the result area shows. |
| roles | Which business roles may open the page, and which may do more than view? | Role names and the action each role may take. One role that only opens the page is enough. |

How to read an answer:

- “Temporary, in the browser” and “no database” mean the addon stores nothing. Do not add a table or a migration.
- “Kassis login” and “no outside system” mean no egress host.
- “One permission to open the page” means a single `<id>.view` permission. Do not invent more.
- “New page” plus a sidebar label and a section means one sidebar entry in that section. The visual shell is still the Kassis card layout, which the user does not have to describe.
- “Basic arithmetic” describes the calculation. It does not describe cards, fields, or the menu.
- “Skip” on a topic means that topic stays out of the build. Record it as a gap. Do not fill the gap with a guess.
- A title, a version line, or the words “Business Requirements Document” are not an answer.

#### What the agent must take from Kassis

The user describes the business. The agent already knows the host, and it uses these facts without asking for them.

| Need | Take it from | Do this |
| --- | --- | --- |
| Page shell | The Kassis page pattern: one outer card, inner cards, host fields and buttons | Build the screen that way whenever the document says “new page”. |
| Sidebar entry | The label and section from the document. The registration is `addonConfig` with `route`, `displayName`, and `menuGroup`, the same shape party-management exports | Register that entry. A route alone does not appear in the sidebar. |
| Open permission | `<addon id>.view` | Put that on the page route and in the manifest. Add another permission only when the document names a distinct action. |
| Reading or writing Kassis data | The host facade for that record: cases, documents, parties, audit, approvals | Call the facade. Do not add an addon database for data Kassis already keeps. |
| Identity | The signed-in Kassis principal | Check `<id>.view` with the host permission check. |
| Words on the screen | Locale files `src/ui/locales/en.json` and `fr.json` | No raw sentences in the component. |
| UI bundle | `react` and `react/jsx-runtime`, provided by the host at runtime | Declare `react` in dependencies. Compile JSX with the automatic runtime. |

Requirement ids stay in the plan and the tests. They do not become role permissions. A manifest permission list of `calculator.fr-01` through `calculator.fr-08` is a scaffold mistake, not a reading of the document.

#### What the agent does on its own

After the documents and the answers are enough, the agent writes `REQUIREMENTS.md` and `PLAN.md`, scaffolds the code rows, and stops before sign and deploy. It chooses the addon folder layout, the manifest mechanics (`runtimeLoad`, `entryFile`, tier, health path), the locale files, and the Kassis card layout. It leaves a gap in the plan when the document says to skip a topic.

The user then accepts the plan once. The agent does not ask for acceptance, does not sign, and does not deploy.

#### What the user provides to the agent

The business document, the answers to the questions the document left open, the addon id, and the publisher. The endpoint, model, and agent key are provided once in Settings. The instance URL, the API token, and the publisher key path are provided at ship, by the user, not by the agent.

### Configuration

Every value the page and the site need. Nothing here is typed into the addon source.

| What | Where it is set | What to put |
| --- | --- | --- |
| Addons folder | Settings on the page. File `~\.kassis\adk-ui-settings.json`. | The parent folder. Default `Documents\Kassis Addons`. Each addon is a child folder. |
| Agent endpoint, model, key | Settings. File `~\.kassis\adk-ui-agent.json`. | The three agent fields above. The key is never copied into the addon. |
| Addon id and publisher | First wizard step, saved into `<addon>\.kassis\adk-ui.json`. | Lowercase id. Publisher `kassis` for a Kassis-published addon. Saving a new id creates the folder and runs `npm install`. |
| Wizard progress | `<addon>\.kassis\adk-ui.json` and `~\.kassis\adk-ui-catalog.json`. | Written by the page. One catalog row per addon id. |
| Instance URL | Ship step. | `http://localhost` when nginx publishes port 80. |
| API token | `KASSIS_ADK_TOKEN` in the environment of the ADK page process. | Create it at `http://localhost/settings/mcp` while signed in as an administrator. Tick write access. Copy `KASSIS_PLUGIN_API_KEY` once. The value starts with `kpk_`. Set the variable, then start the page in that same window. The ship form has no token field. A `kpk_` value is sent as the header `x-kassis-api-key`. |
| Publisher key file | `kassis-addon keys generate --publisher <id>`. The command prints the path. | A file under `~\.kassis\keys\` whose name is the fingerprint and ends in `.key`. Paste that full path into **Publisher key path**. The file stays outside the addon folder. |
| Publisher key on the site | `keys register --instance http://localhost --publisher <id> --key <path>`. | Registers the public key. A second administrator approves **Addon publisher key** at `http://localhost/Atelier#approvals`. The person who registered it cannot approve it. |
| Deployment approval | Opened by Ship. | A second administrator approves **Addon deployment** for that version. The request is on My Plate, labeled `addon_deployment`. It is not in the Approvals card. Until it is applied, the addon is not installed. |
| Profile and attestation | `<addon>\.kassis\`, written when Ship prepares the package. | The page syncs the coding profile and fills blank attestation answers. The user does not edit these to ship. |

`kassis-addon dev` is not one of these settings. This site is already `http://localhost`.

Start the page from the repository root:

```powershell
$env:KASSIS_ADK_TOKEN = "<the key copied from settings/mcp>"
node --experimental-strip-types tools/adk/kassis-addon.mjs ui "C:\Users\Joe Assaf\Documents\Kassis Addons\calculator"
```

The command prints `http://127.0.0.1:<port>/` and waits. Ctrl+C stops it. Restart it after the token or the kit code changes. A new terminal does not have the token until it is set again.

### What the user writes in the business document

The document is the build contract. The agent will not invent the business, and it will not ask the user to design Kassis. The document has to carry the business choices below. If a row is missing, the agent asks the matching question from the table above and waits.

| The document must say | Why the build needs it | What the agent does with it |
| --- | --- | --- |
| What the addon is for, in business language | The requirements and the page title | Addon name, manifest `name`, and the page heading. |
| Addon id, if the business has one | Folder name and manifest `id` | Otherwise the user types the id on the Addon step. |
| Where each fact lives today, and who owns it | Chooses a Kassis record or “nowhere yet” | A facade call, or no storage. |
| What is kept, for how long, and what is temporary | Stops the agent adding a database the business refused | No migration when nothing is kept. A Kassis case or document when the document says the snapshot belongs to that record. |
| What a person can reject, and the result of rejecting | The failure path on the page | A gap when there is no reject step. |
| Outside systems, or “none” | Egress and hosts in the manifest | No egress when the answer is none. A named host when one is given. |
| The calculation or the business rule, with its inputs and result | The logic on the page | Code for that rule only. No sample rules the document did not name. |
| The screen, card by card and field by field | What the inner cards contain | One inner card per group the document names. The outer card is the Kassis default and does not need to be specified. |
| Sidebar label and sidebar section | The menu entry | `displayName` and `menuGroup`. The link is registered by the agent. |
| Business roles, and whether each role only views or does something more | The manifest permissions | `<id>.view` for open. One extra permission per extra action the document names, with a display name a person can read. |
| What is out of scope or skipped | The gaps in the plan | Those features are not built and not given permissions. |

The user does not have to specify the host card chrome, the field component, the login flow, the permission-check API, the file layout, `runtimeLoad`, the JSX runtime, or the locale mechanism. Those are Kassis and kit facts.

A thin document produces a thin addon. “New page” and “basic arithmetic”, with no sidebar line and no field list, is how calculator shipped: a route that calculates, no menu entry, and a bare form on an empty page.

### Unpublish, draft, and delete

Three different actions. Unpublish and Set to draft both disable the addon on the instance. Delete only removes a local draft folder.

| Action | Addon folder | ADK status | Kassis, required | Kassis, today |
| --- | --- | --- | --- | --- |
| Unpublish | Kept. Source, plan, and answers stay. | Unpublished. Can be set back to draft and shipped again. | The addon disappears from the site. `POST /api/v1/addons/<id>/disable` stops the tier 2 process, removes the routes, and unloads the page. `/<id>` and the sidebar entry are gone. The installed package can stay on disk so a later ship can enable it again. | The page calls `POST /api/v1/addons/<id>/disable`. Reload Kassis after it succeeds. |
| Set to draft | Kept. The wizard opens on the saved steps so the user can change them. | Draft. | Same disable as Unpublish, then the ADK status becomes draft. | A published row is disabled on the instance, then marked draft. An unpublished row is only marked draft. |
| Delete | The folder is removed from the addons directory, and the catalog row is removed. | Gone from the list. | Allowed only when Kassis is not running that addon. If a copy was installed, uninstall it before the folder is deleted, so the site cannot keep serving a build whose source is gone. | Delete is offered only for a local draft, and it only removes the folder. It does not call Kassis. |

Unpublish on the list and Unpublish on the Ship step use the same call, `POST /api/v1/addons/<id>/disable`. The instance URL has to be `http://localhost`, and `KASSIS_ADK_TOKEN` has to be set in the page process. Disable needs `system.admin`.

After a successful unpublish or draft, the user reloads Kassis. The page and the sidebar entry are gone. The addon remains in the ADK list. Set to draft is how editing starts again. Ship of a new version is a new **Addon deployment** approval. Delete is only for a draft that Kassis is not running.

## Material for the BRD template

This is the source for a later `.docx` template. It is taken from the calculator trial: the questions stored in `.kassis/adk-ui.json`, the requirements and plan the agent wrote, and the source that was scaffolded from that plan. The screen that is on `http://localhost/calculator` now was added after that scaffold. It is not what the agent delivered.

The kit always starts from four questions: where the data lives and who owns it, what is kept and what is temporary, what a person can reject, and which system outside Kassis is involved. The calculator BRD was a full product document (calculations, cases, issue rules, administration). It did not answer those four in sentences the kit could trust, so the agent asked fourteen questions of its own. Several answers were one word. The agent then wrote nine Must requirements, left three gaps, and the scaffold turned the first eight requirements into empty HTTP routes.

### Questions the agent asked

The words in the answer column are the user’s.

| Id | Question | Answer | How the agent used it |
| --- | --- | --- | --- |
| data | Where does the data live today? | temp in the browser cache | Standalone state is temporary. No addon database. |
| actor-permission | Which existing Kassis permissions should analysts, managers, administrators, and auditors use for calculator access and case creation? | one permission to access the page of the calculator | One page permission. The plan named it `calculator.access`. The scaffold did not use that name. |
| screen-placement | A new page in navigation, or a change to an existing party, deal, or case screen? | new page | FR-01, “reachable in Kassis navigation”. No sidebar label or section was asked, so none was registered. |
| data-location | Where do template, rule, history, and snapshot data live today? | temp in browsedr | Treated as the same temporary browser store. The typo was not clarified until the next storage question. |
| outside-system | Does this addon call any system outside Kassis? If yes, what is its host? | yes authenticated via Kassis | Read as “yes, there is an outside system”, because the word “yes” came first. |
| external-host | What is that outside system’s name and exact host? | its the login of kassis itself. When logged in, a user with the proper role would be able to navigate the page of the calculator | Corrected: Kassis login, no egress host. |
| release-calculations | Which calculation templates are required for release 1, and who owns each formula and threshold? | confirmed | Not usable. “Confirmed” names no formula and no owner. |
| release-calculations-list | What is that list, and who owns each formula? | its a calculator so it just caluclated | Still not a formula list. |
| calculation-scope | Basic arithmetic, or named business formulas? If none, is release 1 a general arithmetic calculator? | basic arithmetics | FR-03. Operators were not listed. The later screen assumed `+ − × ÷`. |
| browser-storage-scope | Browser only, or also history and case snapshots in Kassis? | I don;t want data persistence in DB | NFR-01. No addon database. |
| case-persistence | May an explicit case still store the snapshot as Kassis evidence, while the calculator itself stores nothing? | confirm | FR-05 and FR-06 stayed in scope. “Confirm” does not name a case template. |
| issue-detection | What sets Pass, Warning, or Issue? If there are no thresholds, may the user open a case from any valid result with a reason? | yes correct | Ambiguous. The question had two parts. |
| no-rule-release | Does that mean manual case creation now, and no Pass/Warning/Issue until rules exist? | ok both are correct. lets move on | GAP-01. Rules are not built. Manual case creation stayed in the requirements. |
| case-template-mapping | Which Kassis case template, and what defaults for title, severity, queue, and assignee? | skip this | GAP-02. The plan said do not invent a mapping. The scaffold still created an empty route for FR-06. |

The kit’s own four questions were not the ones in this list, except `data`. Retention, rejection, and the outside system were asked in the agent’s words instead. The outside-system answer had to be asked twice because “yes authenticated via Kassis” was taken as an external host.

Questions the agent should not have asked the user:

- Which existing Kassis permission names to reuse. The user asked for one permission to open the page. The name `<id>.view` is a kit rule.
- Whether the page is a new navigation entry or a change to party, deal, or case, without also asking the label and the sidebar section. “New page” alone cannot build a menu item.
- The exact host, after the user has said the only login is Kassis.

Questions the BRD left open, which the agent was right to ask, and which a template should make a required field:

- The release-1 calculation, written as operands, operators, and the result. “Confirmed” and “it just calculates” are not a specification.
- Where each fact is stored: browser only, a named Kassis record, or an addon table. One line per fact.
- Whether a person can create a case, and if so the case template and field defaults. “Skip” must be a real choice in the template, not a follow-up after a vague “confirm”.
- Pass, Warning, and Issue rules, or an explicit “no rules in this release”.

### What the agent wrote, and what was built

`REQUIREMENTS.md` has nine Must functional rows and two Must non-functional rows. `PLAN.md` assigns a rung to each. `GAPS.md` blocks rules and the case template. The scaffold then created one server file per FR-01 through FR-08.

| Requirement | What the plan said | What the source contains |
| --- | --- | --- |
| FR-01 New page in navigation | own-code UI | No page in the scaffold. `src/ui/index.ts` was the empty template route, with no component and no sidebar entry. The arithmetic screen was added later, by hand. |
| FR-02 One permission, `calculator.access`, via `ctx.core.users.hasPermission` | facade | No permission check. The manifest permission on the page is `calculator.view`. The route file declares `calculator.fr-02`. |
| FR-03 Basic arithmetic, reject invalid input and division by zero | own-code, in the browser | The stub `GET /fr-03` returns `{ ok: true }`. The arithmetic lives only in the later page. |
| FR-04 Show operands, operation, and result; nothing saved | own-code | Same stub. The later page shows two numbers, an operator, and a result. It does not use a Kassis card. |
| FR-05 Explicit case review, reason, confirm, no automatic case | own-code | Stub `GET /fr-05`. No review screen. |
| FR-06 `ctx.core.cases.create` and `ctx.core.documents.create` after confirmation | facade | Stub `GET /fr-06`. No case call and no document call. The plan said to leave submission disabled until GAP-02 is filled. The scaffold still emitted a route. |
| FR-07 `ctx.audit.record` for calculation and case attempts, actions declared in the manifest | facade | Stub `GET /fr-07`. The manifest audits `calculator.started`, which is the template action, not a calculation. |
| FR-08 Pass / Warning / Issue only after real rules exist | gap | Stub `GET /fr-08` anyway. No thresholds, which matches the gap. The route should not exist. |
| FR-09 Maker-checker for rule administration | gap, extension-point `ctx.extend.registerApprovable` | No approvable record. The manifest provides a capability `calculator.fr-09` at version `1.0.0`. |
| NFR-01 No addon database | no migration | No migration. This part matches. |
| NFR-02 Kassis identity, no egress | no outside host | No egress host in the manifest. This part matches. |

Every stub is the same shape: `createFr0NRouter` mounts `GET /fr-0N` with permission `calculator.fr-0N` and responds `{ ok: true, route: 'fr-0N' }`. `src/server/index.ts` mounts FR-01 through FR-08 and logs `calculator initialized`. Nothing in those files reads the business rules.

`test/server.test.ts` is the template test. It calls `ctx.audit.record`, `ctx.events.publish`, `ctx.jobs.enqueue`, and `ctx.llm.invoke` for `calculator.started`, `calculator.refresh`, and `calculator.summary`. It does not add, divide, open a case, or check a permission. `test/requirements-trace.test.ts` is `assert.ok(true)`. Its comment names FR-01, FR-02, FR-03, NFR-01, and NFR-02, and the test does not read `REQUIREMENTS.md`.

The manifest also carries the template surface the BRD never asked for: event `calculator.started`, job `calculator.refresh`, prompt `calculator.summary`, tier 2, 128 MB, and health path `/health`. Those are kit defaults. A BRD template should not ask the user to design them.

### What the template has to collect

Each section is one thing the user can fill, skip, or mark out of scope. An empty section is a gap. It must not become a route. The scaffold kinds the kit actually has are `ui-page`, `ui-slot`, `route`, `record-type`, `migration`, `event`, `job`, `mcp-tool`, and `capability`. The template should speak in business words. The agent maps a filled section onto one kind.

| Template section | What the user fills | If it is filled | If it is skipped |
| --- | --- | --- | --- |
| Identity | Addon id, name, publisher, one-sentence purpose | Folder, manifest `id` and `name` | The Addon step on the page still asks for the id |
| Release scope | In this release, and explicitly out | Requirements rows and the deferred list | The agent must not import the whole source BRD into the release |
| Screen | Sidebar label, sidebar section, and each card with its fields and the result area | One `ui-page`. Outer card is the Kassis default. `menuGroup` and `displayName` come from the label and section | No page and no sidebar entry. Do not invent “new page” as a route with no menu |
| Access | Who may open the page. Any extra action beyond view, in business words | `<id>.view`, plus one permission per extra action, with a readable display name | View only. Do not ask which host permission to reuse. Do not create a permission per requirement id |
| Data, fact by fact | Name of the fact, where it is read, where it is written, how long it is kept | A Kassis facade when the store is a case, party, document, or audit record. A `migration` only when the user asks for an addon table | Nothing stored. No table |
| Calculation or rule | Inputs, allowed operators or formula, owner, and what is invalid | Browser or server logic for that rule only | No sample formula |
| Decision | What a person can reject, and the result of rejecting | The failure path on the page | No reject step |
| Outside system | None, or name and host | Manifest egress only when a host is named | No egress. “Kassis login” is not a host |
| Record created in Kassis | None, or the case or other record type, the template name, and the field defaults (title, severity, queue, assignee) | `record-type` or a facade call such as `ctx.core.cases.create`, using only the named template | No create call and no route |
| Evidence attached to that record | None, or the snapshot fields | `ctx.core.documents.create` after the user confirms | No document call |
| Issue rules | None this release, or each rule with threshold, result (Pass, Warning, Issue), and owner | Rule evaluation | No Pass/Warning/Issue control, and no stub |
| Rule administration | None, or who may edit rules, versioning, and whether a second person must approve | `ctx.extend.registerApprovable` and `ctx.core.approvals.guard` | No capability named after a requirement |
| Audit the business wants | The business actions to record, such as “calculation run” or “case opened” | Manifest audit actions and `ctx.audit.record` for those names | Do not record the template action `calculator.started` as if it were the business audit |
| Out of scope | History, export, batch, feeds, mobile, automatic case creation, or whatever this release excludes | The deferred list in the requirements | The agent must not copy those BRD sections into Must rows |

A filled calculator template, using the answers already given, would say: id `calculator`, one view permission, new page, sidebar label and section still blank, operators add subtract multiply divide, invalid number and division by zero show no result, inputs live in the browser and are not stored, no outside system, no issue rules, no rule administration, no case until a template is named, no history and no export. The agent would scaffold one `ui-page` and no `fr-0N` routes.

The `.docx` template is not written yet. The table above is the section list it should use, with each section offering a skip choice so a one-word answer is not required.
