---
'@kassis/addon-api': minor
---

Declare the addon host contract on `@kassis/addon-api/host`, and under the runtime import names `@kassis/host-sdk` and `@kassis/addon-ui`. The host still serves the implementation. `browser-externals.json` stays the import map. Needs Joe's review of this surface.
