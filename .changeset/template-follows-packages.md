---
'@kassis/addon-cli': patch
'@kassis/addon-sdk': patch
'@kassis/addon-testkit': patch
---

Scaffold and the addon template depend on the four kit packages. The template version is the fixed-group version, and an MCP tool imports @kassis/addon-api/mcp. The air-gap bundle packs those four packages.
