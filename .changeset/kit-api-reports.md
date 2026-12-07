---
'@kassis/addon-api': patch
'@kassis/addon-cli': patch
'@kassis/addon-testkit': patch
'@kassis/adk-core': patch
'@kassis/adk-protocol': patch
'@kassis/mcp-contract': patch
---

Commit an API Extractor report for each kit package. A report diff without a changeset fails the kit gate, and a breaking signature change needs a minor bump while the package is 0.x plus the api-review label.
