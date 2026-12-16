---
'@kassis/addon-testkit': patch
---

The conformance import check reads imports from the TypeScript syntax tree instead of a token scan. Text in strings, templates, comments and JSX is no longer reported as an undeclared package (KADK-205), for example `${base}/lists/${id}/import-csv`. Real imports the token scan could lose track of, such as `await import('...')` and an import further down a file, are now reported.
