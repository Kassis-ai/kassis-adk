---
'@kassis/addon-api': minor
'@kassis/addon-cli': minor
---

The contract no longer describes a person by a role label. Access comes from permissions: use `hasPermission` in a page and `ctx.users.hasPermission` on the server. Host API stays 1.

- `@kassis/addon-api`: `CaseChatWidgetProps.currentUser` no longer declares `user_role` and `role`. The host widget does not read them. An addon that writes either name in an object literal for that prop removes it. This is a removal from a public type, so it is a breaking bump of the 0.x line.
- `@kassis/addon-cli`, event catalogue of `list_events` and `get_event_schema`: `iam.user.created` and `iam.user.updated` version 2 have no `role`, which was required in version 1. `iam.permission_cache.invalidated` version 2 has no `role`. The 31 events that carried an optional `actor.roles` move to their next version without it. A subscriber that read either field stops reading it and asks for the permission it needs. The version a host emits is the one in its own schema files.
- `@kassis/addon-cli`, client docs: the tiers page says that an addon's service account carries no role name and holds no permission until an operator grants one.
