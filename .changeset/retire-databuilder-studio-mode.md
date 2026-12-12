---
'@kassis/addon-api': minor
---

`StudioMode` no longer lists `dataBuilder`. Kassis removed the Studio data-flow designer (data flows are built in Piper), so a widget declaring that mode was never shown. Addon widgets declare `caseForge`, `dashForge`, `docForge` or `pageForge`.
