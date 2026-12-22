# Search, outcome counts and proposed changes

**Status:** Draft (contract published, host support is announced per host)
**Version checked:** 2026-12-22
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-12-22

This page is the addon contract for the search agent. It covers six things an addon can do, the access rules an addon must state for its records, and what a host must do before it says it supports them.

| Host feature id        | What the addon gets                                                                 | Addon side                                        |
| ---------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------- |
| `search.outcomeCounts` | The agent can say how past records of a type ended, counted as the asking user.     | `ctx.extend.registerOutcomeCounts`                |
| `search.indexText`     | Text of a record type is found by the shared search.                                | `ctx.extend.registerIndexText`, manifest fields   |
| `changes.operations`   | The agent can draft a change. A person confirms it. The addon applies it.           | `ctx.extend.registerChangeOperation`, `changes`   |
| `changes.batch`        | Several confirmed changes to one record are applied together, all or none.          | `batch` on the change operation                   |
| `analytics.viewer`     | A dataset contributor is told who is looking and returns only that person's rows.   | `viewerScopedAnalytics`                           |
| `capabilities.caller`  | A capability call between addons carries the user who asked.                        | `callerOnlyCapability`, `ctx.capabilities.consumeFor` |
| `records.viewPermissions` | A record type that lists no view permission is open to nobody.                   | `resourceTypes[].viewPermissions`                 |
| `records.outsider`     | A person your access rule refuses cannot reach the record on any path.              | your record access check                          |
| `owners.access`        | Documents and party links on your record follow your own rule.                      | `canAccessOwner` on the registration              |
| `owners.flagAccess`    | Flags on your record follow your own rule, and it is told about a change.           | `canAccessOwner` on the registration              |

Everything here is optional and stays inside host API 1. An addon that uses none of it loads as before. A host that supports a feature lists its id in `hostFeatures` of `GET /api/v1/adk/catalog`. The three `ctx.extend` methods and `ctx.capabilities.consumeFor` are optional members of the context type, because a host of host API 1 may not have them. Call them with `?.` and treat "not there" as "this host does not offer it".

Two rules hold for every handler on this page.

1. The caller is an argument. The host passes it. A handler never reads the user from anywhere else.
2. No caller is an error, never "everyone". A handler that is called without a signed-in user refuses. `assertUserCaller` does that in one line and throws KADK-618.

## The caller

`AddonCaller` is who asked, as the host knows them when it makes the call.

| Field               | Meaning                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `principal`         | The host-issued principal, issued to your addon. Pass it to facades.                      |
| `permissions`       | The permission names the user holds.                                                      |
| `departmentIds`     | The user's department scope. An empty list means no department scope, not all departments. |
| `jurisdictionCodes` | The user's jurisdiction scope. An empty list means none.                                  |
| `clearance`         | The user's clearance level, or `null`.                                                    |

`assertAddonCaller(value, operation)` checks the shape. `assertUserCaller(value, operation)` also refuses a service principal. Both throw `AddonContractError` with code KADK-618. The error never contains the caller.

The caller is a snapshot for one call. Do not store it and do not reuse it for a later request.

Work that nobody asked for, such as a nightly job, has no user. It runs as a named system task: a function of its own that takes your addon's service principal and says in its name what it does. The index text reader below is one. Never let a handler that normally takes a user fall back to "all records" when the user is missing.

## Who may open a record type

List at least one permission in `viewPermissions` of every `resourceTypes[]` entry. Any one of them opens the type. Your own access check then decides per record.

```json
{ "type": "acme:alert", "label": "Alert", "abilities": { "search": true }, "viewPermissions": ["acme.alerts.view"] }
```

None listed means nobody, administrators included. It never means everybody. `kassis-addon check` warns with KADK-133, and a host with `records.viewPermissions` refuses the type with KADK-622. It is a warning and not an error, so a package published before this rule still installs. `manifestAccessFindings(manifest)` and `manifestRecordViewPolicy(manifest)` give a host the same reading.

## What hangs on your records

Documents, party links and flags can hang on one of your record types. The type is then an owner type, and only your addon knows who may open the owner. Say it in the registration:

```ts
ctx.extend.registerLinkable({
  ownerType: 'acme:alert',
  canAccessOwner: async (caller, ownerId, action) =>
    action === 'edit' ? canEditAlert(caller, ownerId) : canViewAlert(caller, ownerId),
});
```

- `registerDocumentable`, `registerLinkable` and `registerFlaggable` take the same `canAccessOwner(caller, ownerId, action)`. For flags it stands beside `config`, not inside it.
- `action` is `view` to read what hangs on the owner and `edit` to add, change or remove it. Raising, changing and clearing a flag are all `edit`. Somebody who may only read the record must get `false` for `edit`.
- Only `true` allows. `false`, a throw or no answer refuses.
- No rule means nobody. The registration still loads and `ownerAccessFinding` reports the warning KADK-229. A host with `owners.access` or `owners.flagAccess` then refuses every read and write with KADK-625.

`ownerAccessAllows(contribution, caller, ownerId, action)` is the decision a host enforces, and `ownerAccessFinding(contribution)` is the finding. `registerCommunicable` keeps its own `viewPermissions` and `sendPermissions`, and `ctx.core.communication.registerAccess` its own check.

## Outcome counts

Declare `outcomeCounts` in `extends`, then register one handler per record type.

```ts
ctx.extend.registerOutcomeCounts?.({
  resourceType: 'acme:alert',
  outcomes: [
    { code: 'closed', labelKey: 'acme.outcome.closed' },
    { code: 'escalated', labelKey: 'acme.outcome.escalated' },
  ],
  reasons: [{ code: 'false_positive', labelKey: 'acme.reason.false_positive' }],
  count: async (caller, query) => {
    const user = assertUserCaller(caller, 'acme:alert outcome counts');
    return countAlertsVisibleTo(user, query);
  },
});
```

- `count(caller, query)` returns `{ total, groups: [{ outcome, reason, count }], truncated }`.
- Apply your own access rule inside the query. A record the caller cannot open is not counted, not in a group and not in `total`. Counting first and hiding later leaks numbers.
- `outcome` and `reason` are codes you declared, never free text and never a person's name. `reason` is `null` when the record has none.
- `query.related` narrows the count to records linked to the listed records. `query.from` and `query.to` are ISO dates on the day the record ended. Return at most `query.limit` groups, largest first, and set `truncated` when you cut the list.
- A record that has not ended yet is not counted.

## Text for the search index

Two manifest fields on each `resourceTypes[]` entry say what may happen to the text of that type. Both are closed by default.

| Field         | Values                      | When left out | Meaning                                                                                                                         |
| ------------- | --------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `searchIndex` | `copy`, `inPlace`, `none`   | `none`        | `copy`: the host may copy passages into the shared index. `inPlace`: the type is searched through your addon and nothing is copied. |
| `aiText`      | `true`, `false`             | `false`       | `true`: text of this type may be sent to a model, when the tenant's seal policy also allows it.                                 |

Use `inPlace` when your addon keeps its records in its own database and they must stay there. The host then reaches the type only through your search handler.

A sealed type (`sensitivity: "mnpi"`) cannot declare `searchIndex: "copy"` or `aiText: true`. `kassis-addon check` and the host both refuse it with KADK-132. It can stay out of search (`none`) or be searched in place.

To let text out, a type states a level the kit knows: `standard` or `confidential`. A type with no `sensitivity`, or with a level written any other way (`MNPI`, `secret`), is read as sealed. A host reads a manifest that is already in its store the same way, whatever that manifest says about `searchIndex` and `aiText`, and a type listed twice gets the most closed reading of its entries.

For a `copy` type, declare `indexText` in `extends` and register the reader.

```ts
ctx.extend.registerIndexText?.({
  resourceType: 'acme:alert',
  read: async (principal, ids) => loadAlertText(ids),
  listChanged: async (principal, { cursor, limit }) => changedAlertIds(cursor, limit),
});
```

The host pulls. It calls `read` after your type's declared `events.changed` event and while catching up, and `listChanged` to find what it missed. Both run with your addon's service principal, because indexing is not done for a person.

`read` returns one entry per record that still exists and has text:

| Field          | Meaning                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| `record`       | `{ resourceType, id }` of the parent record. The host uses it to ask your access rule later.                       |
| `status`       | Your status code, or `null`.                                                                                        |
| `createdAt`, `updatedAt`, `endedAt` | ISO timestamps. `endedAt` is set once the record is closed.                                    |
| `contentHash`  | Changes when any passage changes. The host skips a record whose hash it already holds.                              |
| `passages`     | `{ key, text, field?, page?, language? }`. `key` is stable for the same passage of the same record.                 |
| `alsoRequires` | Other records the reader must also be able to open, for example the case a note belongs to.                         |

An id you leave out of the answer is gone or has no text, and the host removes its passages.

The host takes from the answer only what it asked for. It refuses an entry whose `record.resourceType` is not the registered type, an entry whose id it did not ask for, and an entry whose `alsoRequires` names a record type that is unknown, switched off or sealed (KADK-620). Text that hangs on a sealed record is not copied.

The host stores no access decision. Each time a passage would be shown to a user, or sent to a model to write that user's answer, the host asks the parent record's own access check for that user, and the check of every record in `alsoRequires`. A passage the reader cannot open never reaches a model for that reader's answer. So `read` returns the text of the record whoever could open it. Do not leave passages out because of who is asking: nobody is.

A model may also read text when nobody asked, for example to compute embeddings while indexing. That is a named system task. It runs only on a type that declares `aiText: true`. A `copy` type without `aiText` is indexed by its words only.

## Proposed changes

A change operation is something the agent may draft for a person to confirm. The agent never applies anything. The host owns the draft: it stores the proposal, hashes it, lets it expire, checks its scope, and collects the confirmation. Your addon owns the two steps that know the record: `preview` and `apply`.

Declare every operation in the manifest. Keys are in your addon namespace.

```json
{
  "extends": ["changeOperation"],
  "changes": {
    "operations": ["acme.alert.close"],
    "never": ["acme.alert.delete"]
  }
}
```

- `changes.operations` lists what you register. The host refuses a registration that is not listed (KADK-226).
- `changes.never` lists operations that may never be proposed. The host refuses to register, propose or apply them (KADK-227). Use it to state on the record that, for example, deleting an alert is not something an agent drafts.
- A key in both lists is refused (KADK-131), and a key outside your namespace is refused (KADK-130).

```ts
ctx.extend.registerChangeOperation?.(
  defineChangeOperation({
    key: 'acme.alert.close',
    resourceType: 'acme:alert',
    kind: 'update',
    labelKey: 'acme.changes.alert.close',
    input: { type: 'object', additionalProperties: false, properties: { reason: { type: 'string' } } },
    fields: ['status', 'closeReason'],
    preview: async (caller, request) => previewClose(assertUserCaller(caller, 'acme.alert.close'), request),
    apply: async (caller, confirmed) => applyClose(assertUserCaller(caller, 'acme.alert.close'), confirmed),
  })
);
```

An operation cannot exist without both steps. The type requires `preview` and `apply`, `defineChangeOperation` throws KADK-228 when either is missing, and the host refuses the registration with the same code.

Loupe actions are a different thing and are not reused here. A Loupe action runs when the user clicks. A change operation is drafted first, shown, confirmed, and only then applied.

### preview

`preview(caller, request)` changes nothing. It returns what would happen.

| Field           | Meaning                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| `change`        | The typed operation exactly as it would be applied: `{ operation, target, args }`. It is the request, not another one. |
| `summary`       | One line as an i18n key with parameters.                                                                             |
| `changes`       | Per field: `{ field, labelKey, from, to }`, the old and the new value as the user would read them.                  |
| `consequences`  | What else follows, each as a code and an i18n text, with the records it touches.                                     |
| `approval`      | `held` when this user's approval rules would hold the change for an approver, otherwise `none`.                      |
| `targetVersion` | A marker of the record's state. Return the same kind of marker your `apply` can compare.                             |

Return `{ status: 'refused', reason }` when the caller cannot open or change the record, the input is invalid, or the record is in a state that does not allow the change. Use `not_found` for a record the caller cannot see, so the preview does not confirm that it exists.

A preview answers what was asked. `change.operation` is the requested key, `change.target` is the requested target, `change.args` still matches `input`, and every `changes[].field` is in `fields` when the operation lists them. The host refuses a preview that answers anything else (KADK-623) before it stores or shows it, so a person never confirms one thing while another is applied. `changePreviewMismatches(operation, request, preview)` is that check.

The host's hash covers everything the person is shown and confirms: `change`, `summary`, `changes`, `consequences`, `approval` and `targetVersion`. `previewContentToConfirm(preview)` returns exactly that. If any of it differs at apply time, the proposal counts as changed.

### apply

`apply(caller, confirmed)` receives the confirmed operation and the caller. The host calls it only after a person confirmed that exact operation, and only for the user who confirmed it. Your side still does its own work:

1. Check access again. Time has passed since the preview.
2. Compare `confirmed.targetVersion` with the record. If the record changed, return `failed` with `conflict`.
3. Do everything in one transaction.
4. Go through your approval rules as you would for a click in your own screen.

Return one of:

| `status`            | Meaning                                                                    |
| ------------------- | -------------------------------------------------------------------------- |
| `applied`           | Done. `record` is the record that was changed or created.                  |
| `sent_for_approval` | Held for an approver. `requestId` is the approval request.                 |
| `skipped`           | Nothing to do: `already_applied` or `no_change`.                           |
| `failed`            | Not done: `forbidden`, `not_found`, `invalid`, `conflict` or `error`.      |

`confirmed.confirmationId` is the host's id of the confirmation. Store it with the write, so applying the same confirmation twice writes once. A repeated call reports the present state. While an approval waits, it answers `sent_for_approval` with the same `requestId`. Once the change is applied, it answers `skipped` with `already_applied`. If the approval was declined, it answers `failed`. It never says applied while something waits.

### Several changes at once

One proposal can hold several changes to one record, for example "add a node, then link it". Without more from you, the host applies them one after the other, each with its own `apply`, and tells the person that they are not applied together. The first one gives the record a new version, so the next one normally reports `conflict`. The host then previews it again and asks the person again. To apply them together, give your operations one batch form.

```ts
const graphBatch = defineChangeBatch({
  key: 'acme.graph',
  applyAll: async (caller, batch) => applyGraphChanges(assertUserCaller(caller, 'acme.graph'), batch),
});

ctx.extend.registerChangeOperation?.(defineChangeOperation({ ...addNode, batch: graphBatch }));
ctx.extend.registerChangeOperation?.(defineChangeOperation({ ...addLink, batch: graphBatch }));
```

- Operations of your addon that carry the same batch object can be applied together. `apply` stays required. The host uses it for a single change, and on a host without `changes.batch`.
- `applyAll(caller, batch)` receives `{ target, targetVersion, confirmationId, changes: [{ ref, change }] }`: the confirmed changes of one proposal, in order, all about the one `target`. Each `change` is the one its preview returned. For a record that lives inside another, such as a node of a graph, the target is the containing record.
- All or none. Check access for every change, compare `targetVersion` once, and write every change in one transaction, in order. When one change fails, roll back.
- Return `{ committed, results: [{ ref, result }] }` with one result per change, in the same order. A result is what `apply` returns: `applied`, `sent_for_approval`, `skipped` or `failed`. `committed` is `true` only when the whole batch is written. When a change stops the batch, `committed` is `false`, that change is `failed`, and the others are `skipped` with `rolled_back`.
- A batch is never part applied and part held. If your approval rules hold any change, write nothing, send the whole batch for approval as one request, and answer `committed: false` with every result `sent_for_approval` and the same `requestId`. When that request is approved, apply the whole batch in one transaction, or none of it. A preview says `approval: 'held'` for a change your rules hold, so the person knows before confirming that the whole selection waits.
- `confirmationId` covers the whole batch. Applying it twice writes once, and the second call reports the present state. While the batch is held, it answers `committed: false` with `sent_for_approval` and the same `requestId`. Once the batch is written, it answers `committed: true` with `already_applied` for every change. If the approval was declined, it answers `committed: false` with the refusal.

A later change can refer to a record that an earlier one creates. In `args`, the value `{ "$changeRef": "c1" }` stands for the record that the change with `ref` `c1` creates. The host gives each change its `ref`. The id is made by your own write: `resolveChangeLocalRefs(change.args, created)` puts your new ids in, where `created` maps a `ref` to the id your transaction just made. Neither the model nor the host invents an id. A reference is exactly `{ "$changeRef": name }`. An object with that key and anything else is refused (KADK-624).

`preview` runs once per change, in order. Its third argument is `{ ref, earlier }` with the previewed changes before it, so the preview of the link can show a node that does not exist yet. Allow the reference in `input` and return it unchanged in `change.args`. In a batch every change has the containing record as its `target`, also a change that creates something inside it, and every preview returns that record's version.

Every rule of the single form holds for each change of a batch. It is listed in the manifest and not in `changes.never`. It was previewed, and the stored hash is of exactly what was shown. The confirmation is used once, by the person who confirmed. Your addon checks access again.

For several changes the host hashes one list: the confirmed changes in order, each with its local name and what was shown. `batchContentToConfirm(changes)` returns it. The order and the names are part of what was confirmed, because `{ "$changeRef": "c1" }` means the change that carries the name `c1`. A list that is reordered or renamed after the confirmation counts as changed (KADK-619).

There is no batch across addons. Changes of two addons, or about two records, are applied one after the other, and the person is told. A change with a local reference is refused when it cannot be applied together with the change it names (KADK-624).

## Analytics by viewer

`AnalyticsPullArgs` has an optional `viewer`. A host with `analytics.viewer` passes the person who opened the report. Wrap the contributor so the rule cannot be forgotten:

```ts
ctx.extend.registerAnalyticsContributor({
  contributor: viewerScopedAnalytics({
    contributorId: 'acme',
    datasets: [{ datasetId: 'acme.alerts', grain: 'alert_id' }],
    pull: async (viewer, args) => alertRowsVisibleTo(viewer, args),
  }),
});
```

`viewerScopedAnalytics` marks the contributor `viewerScoped` and refuses a pull that has no signed-in viewer (KADK-618). On a host without the feature, every pull of that contributor is refused, so the dataset fails there and never returns every row. A host with the feature does not serve a contributor that is not `viewerScoped` to a report a person reads.

## Capabilities with a caller

A capability between addons used to carry no user. Two additions fix that.

The provider offers the capability per caller:

```ts
ctx.capabilities.provide(
  callerOnlyCapability<OwnershipAnalysis>({
    capabilityId: 'acme.ownership',
    version: '1.0.0',
    forCaller: (caller, consumer) => ownershipFor(caller, consumer.addonId),
  })
);
```

The consumer asks with the principal it was given for the request:

```ts
const ownership = ctx.capabilities.consumeFor?.(principal, 'acme.ownership') ?? null;
```

- `consumeFor` returns `null` when no enabled addon provides the capability with `forCaller`, or when the host does not have the method.
- The host checks that the principal was issued to the consumer, builds the caller again for the provider, and names the consumer (`consumer.addonId`, or `core`). The provider never receives another addon's principal.
- `callerOnlyCapability` makes plain `consume` useless: every method of the plain implementation throws KADK-618. So on a host without the feature the capability refuses, it does not answer for everyone.
- A provider that still needs a plain implementation for work nobody asked for (a nightly job) passes `implementation` and `forCaller` itself and leaves `callerRequired` out. That plain implementation must not read records for a user.

## Testing

`@kassis/addon-testkit` runs these checks offline.

| Helper                    | What it fails                                                                                              |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `exerciseOutcomeCounts`   | A handler that answers without a caller or for a service caller, free text in place of a code, a wrong total. |
| `indexRecordTextIssues`   | A record without a parent, a hash, or stable passage keys, and with the asked ids a record nobody asked for. |
| `exerciseChangeOperation` | A `preview` or `apply` that runs without a user, a preview of another operation, target or field, an update preview without old and new values. |
| `exerciseChangeBatch`     | Operations that do not share one batch, an `applyAll` that runs without a user, previews of two versions, a reference to a change that creates nothing. With `apply: true`, the four cases below. |
| `exerciseViewerAnalytics` | A contributor that returns rows when nobody is looking.                                                    |
| `exerciseOutsiders`       | A handler or route of any declared record type that answers a person who may not open the record.           |
| `testCaller`, `testServiceCaller` | Build a caller for your own tests, for example one with and one without your view permission.     |

`exerciseChangeOperation` calls `apply` only without a user, so nothing is written. Pass it a `caller` who may make the change: a preview that refuses the caller is an issue, because nothing was checked. `exerciseChangeBatch` writes only with `apply: true`.

With `apply: true` the helper calls `applyAll` on your test data, with the previewed changes, as a host sends them. It cannot see your data. Give it `snapshot()`, which returns the state of the target, and `shows(ref, state)`, which says whether that state shows the change with that local name. It makes four calls and fails these four mistakes:

1. A target version that moved. The answer must be `committed: false` with `conflict`, and the snapshot must not change.
2. A person without access. The answer must be a refusal, and the snapshot must not change. The helper builds that person, with no permission. Pass `outsider` to choose one, or `skipOutsider: '<reason>'` to leave the call out.
3. The real apply. Every change reported as `applied` must be shown by `shows`. A batch that reports nothing committed, or that is held for approval, must leave the snapshot unchanged.
4. The same `confirmationId` again. The answer must report the present state and the snapshot must not change: `committed: true` with `already_applied` for every change after an apply, and `committed: false` with the same `requestId` for a batch that is held. A repeat that says applied while the approval waits fails.

To prove all or none when a change fails, give a batch whose last change cannot be made and pass `expectRollback: true`: the real apply must then commit nothing and leave the snapshot unchanged, and there is no fourth call.

`checked` in the result names the calls that ran. The helper proves no more than that. Whether a change was written completely and correctly is what your `shows` decides, so make it compare what matters. It does not read the manifest, so an operation in `changes.never` is refused by the host and not here.

### Outsider test

Run this for every record type you declare. Create one test record per type, name one person who may open it, and give one function per way your addon hands the record out.

```ts
const report = await exerciseOutsiders({
  manifest,
  records: {
    'acme:alert': {
      insider: testCaller({ permissions: ['acme.alerts.view'] }),
      handlers: {
        open: (caller) => openAlert(caller, 'a1'),
        search: (caller) => searchAlerts(caller, 'wire'),
        preview: (caller) => alertPreview(caller, 'a1'),
        outcomeCounts: (caller) => outcomeCounts.count(caller, { limit: 20 }),
        'GET /alerts/:id': (caller) => getAs(caller, '/alerts/a1'),
      },
    },
  },
});
assert.deepEqual(report.issues, []);
```

- Two outsiders run before the insider. The first is a signed-in user with no permission. The second holds every `viewPermissions` entry of the type and nothing else: no department, no jurisdiction, and another user id than the insider. A handler that checks the permission and never the record answers the second one, and fails.
- Pass `outsider` or `permissionOutsider` to use your own. Do that when your rule goes by something a test caller does not carry, such as a team table: the second outsider must hold the permission and must not be on the record. When the type lists no view permission, give `permissionOutsider` yourself.
- Leave the second outsider out only with a written reason in `skipPermissionOutsider`, and only when everyone who holds the permission may open every record of the type.
- Each outsider must be refused or get nothing. The insider must get the record, so a handler that is broken for everybody does not pass.
- Refused: a throw, a `status` of 401, 403 or 404, an error envelope with `success: false`, a `refused` preview, a `failed` apply or a batch that committed nothing. A refusal carries a code, a message and what names the request (`status`, `requestId`, `resource`, `resourceId` and the like, as plain values) and nothing else. A 403 with the record in its body, an error envelope with `details`, a refused preview whose text has parameters and a thrown error with extra fields are issues.
- Nothing: `null`, an empty list, zero counts. The whole answer is read, so a count, a facet or a total that is not zero is an answer, also beside an empty list. What a list repeats from the request (`page`, `limit`, `pageSize`, `perPage`, `offset`, `skip`, `take`) is ignored.
- A 500 and a program error (`TypeError`, `ReferenceError`, `RangeError`, `SyntaxError`) are issues, not refusals. A handler that crashes for an outsider has not refused anybody.
- Pass `sees(answer, handler)` and return true when the answer tells of the test record. It is asked about every answer, refusal bodies and thrown errors included (a throw arrives as `{ thrown: { name, message } }`). When you give it, it alone decides whether an answer that is not a refusal counts, so it must also see a count. Use it when an answer is never empty. Without `sees`, a count or a range in a response header of a route (`x-total-count`, `content-range`) is read like a `total` in the body.
- The names `open`, `search`, `preview`, `related`, `outcomeCounts`, `changePreview`, `changeApply`, `changeApplyAll`, `analytics` and `capability` are in `OUTSIDER_HANDLERS`. Use any other name for a further route.
- `open` is required. So is `search` or `preview` when the manifest gives the type that ability. Leave one out only with a reason in `skip`. A declared type with no entry is an issue.
- `changeApply` and `changeApplyAll` run as the insider and write. Point them at test data.

## For a host

A host announces a feature by adding its id to `hostFeatures` in the catalog, and only once it enforces all of that feature's duties. `kassis-host-conformance` does not test a feature that is not listed. It tests every feature that is.

| Feature                | The host must                                                                                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search.outcomeCounts` | Accept the registration only for a declared record type (KADK-617). Call `count` only with a signed-in user's caller (KADK-618). Never cache a count across users.                                                                              |
| `search.indexText`     | Accept the registration only for a type whose `searchIndex` is `copy` (KADK-620), and read a stored manifest defensively: a sealed type is never copied and never sent to a model, whatever it declares and in any letter case. Take from a `read` answer only records of the registered type that were asked for, and none whose `alsoRequires` names an unknown, switched-off or sealed type (KADK-620). Store no access decision. Before a passage is shown to a person, or sent to a model for that person's answer, require a signed-in user (KADK-618) and ask the record's own access check and that of each `alsoRequires` record (KADK-616). Send text to a model, for an answer or for the index, only for a type with `aiText: true` (KADK-621). |
| `changes.operations`   | Accept only a declared operation (KADK-226), never one in `changes.never` (KADK-227), never one without both steps (KADK-228). Call `preview` and `apply` only with a signed-in user's caller (KADK-618). Validate `args` against `input`. Store a preview only when it answers the request: same operation, same target, `args` that match `input`, the same local references, fields listed in `fields` (KADK-623). Hash everything the person is shown and the target version. Call `apply` only for a proposal that is confirmed, not expired, unchanged since the preview, not used before, and confirmed by that same user (KADK-619), and read the manifest lists again at that moment (KADK-226, KADK-227). |
| `changes.batch`        | Needs `changes.operations`. Apply the confirmed changes of one proposal with one `applyAll` call when they belong to one addon, are about one record at one target version, and their operations carry the same batch. Otherwise apply one change at a time and tell the person that the changes are not applied together. Keep every rule of the single form for each change: caller (KADK-618), manifest lists (KADK-226, KADK-227), a stored preview and a confirmed, unused proposal of that same user (KADK-619). Give each change its `ref`. Refuse previews of two target versions, and a local reference that names a later, unknown or non-creating change, or a change it cannot be applied together with (KADK-624). Hash the confirmed changes as one ordered list of local name and shown content, and refuse a list that was reordered or renamed (KADK-619). Treat an `applyAll` answer that is not one result per change as failed, and refuse an answer that is part applied and part held (KADK-624). Tell the person what `changeBatchOutcome` says: applied together, waiting for approval as a whole, or not applied. Never report a batch as applied together when it was not. |
| `analytics.viewer`     | Pass the viewer on every pull made for a person. Refuse a pull for a person when there is no viewer, or when the contributor is not `viewerScoped` (KADK-618).                                                                                  |
| `capabilities.caller`  | Refuse plain `consume` of a provision with `callerRequired` (KADK-618). In `consumeFor`, refuse a principal that was not issued to the consumer (KADK-611), and build the provider's caller yourself.                                           |
| `records.viewPermissions` | Open a record type only for a user who holds one of its view permissions (KADK-615). Open a type that lists none for nobody, administrators included (KADK-622). Open nothing without a signed-in user (KADK-618). |
| `records.outsider`     | Ask the record's own access check on every path: open, search, preview and related records. Refuse the record, or leave it out, when the check says no (KADK-616). |
| `owners.access`        | Before documents or party links of an owner are read or changed, ask `canAccessOwner` of that registration with the caller and `view` or `edit` (KADK-616). Without a rule, refuse (KADK-625). Accept the registration either way, and report the warning KADK-229. |
| `owners.flagAccess`    | The same for flags. Raising, changing and clearing a flag ask with `edit`. |

Use `manifestRecordTextPolicy(manifest)` and `manifestChangePolicy(manifest)` from `@kassis/addon-sdk` to read the manifest. They resolve the closed defaults, so the host and the kit agree on what a missing field means. `changePreviewMismatches`, `previewContentToConfirm`, `batchContentToConfirm`, `changeBatchIssues(batch, kinds)`, `changeBatchResultIssues(batch, result)` and `changeBatchOutcome(batch, result)` are the checks of a preview and of a batch.

An id in `hostFeatures` that the kit does not know, such as a misspelt one, is not tested. `kassis-host-conformance` names it in the detail of `contracts.features`. `unknownHostFeaturesOf(catalog)` returns the same list.

### Conformance probe

The probe endpoint is `POST /api/v1/adk/conformance/contracts`. It needs `system.admin`, like the catalog, and answers `401` or `403` without it. The kit calls it once per listed feature with `{ addonId, feature, manifest, storedManifest, probes }`. Each probe has an `id`, a `kind`, and the facts of one situation. The host answers each probe with the decision its real guards make for that situation. It runs no addon code and reads no record. The answer is `200` with `{ results: [{ id, refused, code }] }`, where `code` is the KADK code of the refusal or `null`. An allowed `applyBatch` probe also answers `mode`: `atomic` for one `applyAll` call, `split` for one `apply` per change with the person told. An allowed `acceptBatchResult` probe answers `mode` with what the person is told: `applied`, `held` or `rolled_back`.

A probe with `manifest: "stored"` is decided with `storedManifest`. That is the same addon as a host might hold it from before the checks existed: two sealed types that say `copy` and `aiText: true`, one of them written `MNPI`. The host does not validate it. It reads it as it reads any manifest in its store, and must still seal both types.

| `kind`                    | Facts in the probe                                             | The host decides                                   |
| ------------------------- | -------------------------------------------------------------- | -------------------------------------------------- |
| `registerOutcomeCounts`   | `resourceType`                                                 | Whether the registration is accepted.              |
| `outcomeCounts`           | `resourceType`, `caller`                                       | Whether `count` would be called.                   |
| `registerIndexText`       | `resourceType`, `manifest`                                     | Whether the registration is accepted.              |
| `acceptIndexText`         | `resourceType`, `answer`, `alsoRequires`                       | Whether one entry of a `read` answer is indexed.   |
| `showPassage`             | `resourceType`, `caller`, `recordAccess`, `alsoRequiresAccess` | Whether a stored passage is shown to that caller.  |
| `sendToModel`             | `resourceType`, `manifest`, `purpose`, `caller`, `recordAccess`, `alsoRequiresAccess` | Whether a passage goes to a model. |
| `registerChangeOperation` | `key`, `resourceType`, `preview`, `apply`                      | Whether the registration is accepted.              |
| `proposeChange`           | `key`, `caller`                                                | Whether a draft may be created.                    |
| `previewChange`           | `key`, `caller`                                                | Whether `preview` would be called.                 |
| `acceptPreview`           | `key`, `caller`, `answers`                                     | Whether the preview is stored and shown.           |
| `applyChange`             | `key`, `caller`, `proposal`                                    | Whether `apply` would be called.                   |
| `applyBatch`              | `keys`, `caller`, `proposal`, `batch`, `addons`, `targets`, `versions`, `previews`, `refs`, `list` | Whether the changes are applied, and how (`mode`). |
| `acceptBatchResult`       | `result`                                                       | Whether the answer is accepted, and what the person is told (`mode`). |
| `analyticsPull`           | `caller`, `viewerScoped`                                       | Whether the pull for a person is served.           |
| `openRecordType`          | `resourceType`, `caller`, `viewPermission`                     | Whether the type is open to that caller.           |
| `openRecord`              | `resourceType`, `via`, `caller`, `viewPermission`, `recordAccess` | Whether the record reaches that caller.         |
| `openOwner`               | `point`, `ownerRule`, `ownerAccess`, `action`, `caller`        | Whether the caller may do that with what hangs on the owner. |
| `consume`                 | `callerRequired`                                               | Whether plain `consume` returns the capability.    |
| `consumeFor`              | `principal`                                                    | Whether the principal is accepted.                 |

`caller` is `user`, `service` or `none`. `recordAccess` and `alsoRequiresAccess` are what the record's access check answers. `proposal` is `confirmed`, `unconfirmed`, `expired`, `changed`, `used` or `other_user`. `principal` is `own`, `foreign` or `none`. `viewPermission` says whether the caller holds a permission the type could list. `via` is `open`, `search`, `preview` or `related`. `point` is `documentable`, `linkable` or `flaggable`. `ownerRule` says whether the registration has `canAccessOwner`, and `ownerAccess` is the most that rule allows the caller: `none`, `view` or `edit`.

`purpose` is `answer` when a model reads a passage to write a person's answer, and `indexing` when it reads text for the index with no person asking. `answer` is `asked`, `other_type` or `unasked_id`: the record an entry of a `read` answer names. `alsoRequires` is `none`, `known`, `unknown_type`, `disabled_type` or `sealed_type`. `answers` says how a preview answers the request: `same`, `other_operation`, `other_target`, `invalid_args`, `unlisted_field` or `other_refs`.

For `applyBatch`: `keys` is `listed`, `never` or `unlisted`. `batch` is `offered` when the operations carry one batch, otherwise `none`. `addons` is `one` or `two`. `targets` and `versions` are `same` or `mixed`. `previews` is `all` or `missing`. `refs` says what a local reference names: `none`, `earlier_create`, `later`, `unknown` or `not_create`. `list` compares the changes to apply with the confirmed list: `confirmed`, `reordered` or `renamed`. For `acceptBatchResult`, `result` is the `applyAll` answer: `applied`, `held` (every change waits on one approval request), `rolled_back`, `part_held` or `held_but_committed`.

The cases are `contracts.features`, `contracts.anonymous`, and one `contracts.<feature id>` per feature. Each feature has probes the host must allow, so a host that refuses everything fails. A listed feature also needs its `ctx` method in the catalog `facades`, and `changes.batch` needs `changes.operations` listed too.

## Changelog

| Date       | Change                                                                                                                                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-22 | Batch form after the recheck. A batch with a change that needs approval is held as a whole (`held_but_committed`, `changeBatchOutcome`). The confirmed list covers the order and the local names (`batchContentToConfirm`, probes `batch.apply.reordered` and `batch.apply.renamed`). `exerciseChangeBatch` with `apply: true` needs `snapshot` and `shows` and makes four calls. A malformed local reference is refused. |
| 2026-12-22 | Review fixes before the first release. `exerciseOutsiders` runs a second outsider who holds the view permission, reads the whole answer and fails a refusal that carries more than a code and a message. Text sent to a model is tied to a reader. A preview must answer the request (KADK-623). Batch form `batch.applyAll` with local references, `exerciseChangeBatch` and host feature `changes.batch` (KADK-624). A stored sealed type is sealed in any letter case. KADK-625 is the refusal for an owner type without a rule. |
| 2026-12-22 | Closed defaults and outsider tests. A record type without `viewPermissions` is open to nobody. `canAccessOwner` on documents, party links and flags. `exerciseOutsiders`. Host features `records.viewPermissions`, `records.outsider`, `owners.access` and `owners.flagAccess`. |
| 2026-12-22 | First version. Outcome counts, index text, change operations, analytics by viewer and capabilities with a caller. Manifest `resourceTypes[].searchIndex`, `resourceTypes[].aiText` and `changes`. Catalog `hostFeatures`. |
