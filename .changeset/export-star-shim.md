---
'@kassis/addon-testkit': patch
---

Host conformance follows `export*from` shims with the spaces removed, which is how a minifier writes the import-map entry. The export names are still read from the chunk that shim points at.
