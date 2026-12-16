---
'@kassis/addon-api': minor
'@kassis/addon-sdk': minor
---

Declare the host names first-party addons used through `@/` aliases, so they can import them from `@kassis/host-sdk` instead: auth, page URLs, studio page widgets, settings and i18n, reference data pickers, schema form renderers, documents, the investigation wizard and case creation, party groups, questionnaires and compliance scores. Two new modules, `@kassis/host-sdk/studio` and `@kassis/host-sdk/documents`, join the browser externals map. Types are loose for now; exact props follow per addon. The confirm dialog component is `ConfirmDialogPanel`, because `ConfirmDialog` already names the type of `confirmDialog()`.
