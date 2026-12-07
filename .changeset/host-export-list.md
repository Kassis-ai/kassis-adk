---
'@kassis/addon-testkit': patch
---

Host conformance checks runtime names against the import-map module's export list. Production serves `/host-sdk/*.js` as `export *` onto a minified chunk, so a text search of that file does not see the export names.
