# Search, outcome counts and proposed changes

**Status:** Draft (contract published, host support is announced per host)
**Version checked:** 2026-12-22
**Technical owner:** Platform Engineering (ADK)
**Last reviewed:** 2026-12-22

This page is the addon contract for the search agent. It covers five things an addon can do, the access rules an addon must state for its records, and what a host must do before it says it supports them.

| Host feature id        | What the addon gets                                                                 | Addon side                                        |
| ---------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------- |
| `search.outcomeCounts` | The agent can say how past records of a type ended, counted as the asking user.     | `ctx.extend.registerOutcomeCounts`                |
| `search.indexText`     | Text of a record type is found by the shared search.                                | `ctx.extend.registerIndexText`, manifest fields   |
| `changes.operations`   | The agent can draft a change. A person confirms it. The addon applies it.           | `ctx.extend.registerChangeOperation`, `changes`   |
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
- No rule means nobody. The registration still loads, the host reports KADK-229, and a host with `owners.access` or `owners.flagAccess` refuses every read and write.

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

The host stores no access decision. Each time a passage would be shown to a user, the host asks the parent record's own access check for that user, and the check of every record in `alsoRequires`. So `read` returns the text of the record whoever could open it. Do not leave passages out because of who is asking: nobody is.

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
| `change`        | The typed operation exactly as it would be applied: `{ operation, target, args }`. The host hashes this.            |
| `summary`       | One line as an i18n key with parameters.                                                                             |
| `changes`       | Per field: `{ field, labelKey, from, to }`, the old and the new value as the user would read them.                  |
| `consequences`  | What else follows, each as a code and an i18n text, with the records it touches.                                     |
| `approval`      | `held` when this user's approval rules would hold the change for an approver, otherwise `none`.                      |
| `targetVersion` | A marker of the record's state. Return the same kind of marker your `apply` can compare.                             |

Return `{ status: 'refused', reason }` when the caller cannot open or change the record, the input is invalid, or the record is in a state that does not allow the change. Use `not_found` for a record the caller cannot see, so the preview does not confirm that it exists.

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

`confirmed.confirmationId` is the host's id of the confirmation. Store it with the write, so applying the same confirmation twice returns `skipped` with `already_applied`.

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
| `indexRecordTextIssues`   | A record without a parent, a hash, or stable passage keys.                                                 |
| `exerciseChangeOperation` | A `preview` or `apply` that runs without a user, a preview without old and new values.                     |
| `exerciseViewerAnalytics` | A contributor that returns rows when nobody is looking.                                                    |
| `exerciseOutsiders`       | A handler or route of any declared record type that answers a person who may not open the record.           |
| `testCaller`, `testServiceCaller` | Build a caller for your own tests, for example one with and one without your view permission.     |

`exerciseChangeOperation` calls `apply` only without a user, so nothing is written.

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

- The outsider is `testCaller()`, a signed-in user with no permission. Pass `outsider` to test somebody closer, for example a person with the view permission who is not on the record's team.
- Each handler runs as the outsider first and as the insider second. The outsider must be refused or get nothing. The insider must get the record, so a handler that is broken for everybody does not pass.
- Refused: a throw, a `status` of 401, 403 or 404, an error envelope with `success: false`, a `refused` preview or a `failed` apply. Nothing: `null`, an empty list, zero counts. Anything else is an answer. A 500 is an issue.
- When an answer is never empty, pass `sees(answer, handler)` and return true when it contains the test record.
- The names `open`, `search`, `preview`, `related`, `outcomeCounts`, `changePreview`, `changeApply`, `analytics` and `capability` are in `OUTSIDER_HANDLERS`. Use any other name for a further route.
- `open` is required. So is `search` or `preview` when the manifest gives the type that ability. Leave one out only with a reason in `skip`. A declared type with no entry is an issue.
- `changeApply` runs as the insider and writes. Point it at test data.

## For a host

A host announces a feature by adding its id to `hostFeatures` in the catalog, and only once it enforces all of that feature's duties. `kassis-host-conformance` does not test a feature that is not listed. It tests every feature that is.

| Feature                | The host must                                                                                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search.outcomeCounts` | Accept the registration only for a declared record type (KADK-617). Call `count` only with a signed-in user's caller (KADK-618). Never cache a count across users.                                                                              |
| `search.indexText`     | Accept the registration only for a type whose `searchIndex` is `copy` (KADK-620). Store no access decision. Before a passage is shown, ask the record's own access check and that of each `alsoRequires` record (KADK-616). Send text to a model only for a type with `aiText: true` (KADK-621). |
| `changes.operations`   | Accept only a declared operation (KADK-226), never one in `changes.never` (KADK-227), never one without both steps (KADK-228). Call `preview` and `apply` only with a signed-in user's caller (KADK-618). Call `apply` only for a proposal that is confirmed, not expired, unchanged since the preview, not used before, and confirmed by that same user (KADK-619). |
| `analytics.viewer`     | Pass the viewer on every pull made for a person. Refuse a pull for a person when there is no viewer, or when the contributor is not `viewerScoped` (KADK-618).                                                                                  |
| `capabilities.caller`  | Refuse plain `consume` of a provision with `callerRequired` (KADK-618). In `consumeFor`, refuse a principal that was not issued to the consumer (KADK-611), and build the provider's caller yourself.                                           |
| `records.viewPermissions` | Open a record type only for a user who holds one of its view permissions (KADK-615). Open a type that lists none for nobody, administrators included (KADK-622). Open nothing without a signed-in user (KADK-618). |
| `records.outsider`     | Ask the record's own access check on every path: open, search, preview and related records. Refuse the record, or leave it out, when the check says no (KADK-616). |
| `owners.access`        | Before documents or party links of an owner are read or changed, ask `canAccessOwner` of that registration with the caller and `view` or `edit` (KADK-616). Without a rule, refuse (KADK-229). Accept the registration either way. |
| `owners.flagAccess`    | The same for flags. Raising, changing and clearing a flag ask with `edit`. |

Use `manifestRecordTextPolicy(manifest)` and `manifestChangePolicy(manifest)` from `@kassis/addon-sdk` to read the manifest. They resolve the closed defaults, so the host and the kit agree on what a missing field means.

### Conformance probe

The probe endpoint is `POST /api/v1/adk/conformance/contracts`. It needs `system.admin`, like the catalog, and answers `401` or `403` without it. The kit calls it once per listed feature with `{ addonId, feature, manifest, probes }`. Each probe has an `id`, a `kind`, and the facts of one situation. The host answers each probe with the decision its real guards make for that situation. It runs no addon code and reads no record. The answer is `200` with `{ results: [{ id, refused, code }] }`, where `code` is the KADK code of the refusal or `null`.

| `kind`                    | Facts in the probe                                             | The host decides                                   |
| ------------------------- | -------------------------------------------------------------- | -------------------------------------------------- |
| `registerOutcomeCounts`   | `resourceType`                                                 | Whether the registration is accepted.              |
| `outcomeCounts`           | `resourceType`, `caller`                                       | Whether `count` would be called.                   |
| `registerIndexText`       | `resourceType`                                                 | Whether the registration is accepted.              |
| `showPassage`             | `resourceType`, `caller`, `recordAccess`, `alsoRequiresAccess` | Whether a stored passage is shown to that caller.  |
| `sendToModel`             | `resourceType`                                                 | Whether text of the type may go to a model.        |
| `registerChangeOperation` | `key`, `resourceType`, `preview`, `apply`                      | Whether the registration is accepted.              |
| `proposeChange`           | `key`, `caller`                                                | Whether a draft may be created.                    |
| `previewChange`           | `key`, `caller`                                                | Whether `preview` would be called.                 |
| `applyChange`             | `key`, `caller`, `proposal`                                    | Whether `apply` would be called.                   |
| `analyticsPull`           | `caller`, `viewerScoped`                                       | Whether the pull for a person is served.           |
| `openRecordType`          | `resourceType`, `caller`, `viewPermission`                     | Whether the type is open to that caller.           |
| `openRecord`              | `resourceType`, `via`, `caller`, `viewPermission`, `recordAccess` | Whether the record reaches that caller.         |
| `openOwner`               | `point`, `ownerRule`, `ownerAccess`, `action`, `caller`        | Whether the caller may do that with what hangs on the owner. |
| `consume`                 | `callerRequired`                                               | Whether plain `consume` returns the capability.    |
| `consumeFor`              | `principal`                                                    | Whether the principal is accepted.                 |

`caller` is `user`, `service` or `none`. `recordAccess` and `alsoRequiresAccess` are what the record's access check answers. `proposal` is `confirmed`, `unconfirmed`, `expired`, `changed`, `used` or `other_user`. `principal` is `own`, `foreign` or `none`. `viewPermission` says whether the caller holds a permission the type could list. `via` is `open`, `search`, `preview` or `related`. `point` is `documentable`, `linkable` or `flaggable`. `ownerRule` says whether the registration has `canAccessOwner`, and `ownerAccess` is the most that rule allows the caller: `none`, `view` or `edit`.

The cases are `contracts.features`, `contracts.anonymous`, and one `contracts.<feature id>` per feature. Each feature has probes the host must allow, so a host that refuses everything fails. A listed feature also needs its `ctx` method in the catalog `facades`.

## Changelog

| Date       | Change                                                                                                                                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-22 | Closed defaults and outsider tests. A record type without `viewPermissions` is open to nobody. `canAccessOwner` on documents, party links and flags. `exerciseOutsiders`. Host features `records.viewPermissions`, `records.outsider`, `owners.access` and `owners.flagAccess`. |
| 2026-12-22 | First version. Outcome counts, index text, change operations, analytics by viewer and capabilities with a caller. Manifest `resourceTypes[].searchIndex`, `resourceTypes[].aiText` and `changes`. Catalog `hostFeatures`. |
