---
"@kassis/addon-api": patch
"@kassis/addon-cli": patch
"@kassis/adk-core": patch
"@kassis/adk-protocol": patch
"@kassis/adk-ui": patch
---

Add the local ADK page so an end user can order BRDs, plug in an agent, accept a plan, and ship from the page. Scanned PDFs are read from the page image. Settings hold the addons folder and the agent, each new addon is its own folder, and a saved addon can be reopened or unpublished. A new addon route includes a screen component so the host can render it.
