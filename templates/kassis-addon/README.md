# **ADDON_NAME**

Addon `__ADDON_ID__`, publisher `__PUBLISHER__`. Routes mount at `/api/v1/addons/__ADDON_ID__`.

The server bundle is `dist/server/index.js`. When this addon has a UI, the host URL is `/addons-ui/__ADDON_ID__/index.js` and the built file is `frontend/dist/index.js`.

Import the contract from `@kassis/addon-api` (MCP tools from `@kassis/addon-api/mcp`), addon types from `@kassis/addon-sdk`, tests from `@kassis/addon-testkit`, and commands from `@kassis/addon-cli`. A page the host draws still imports `@kassis/host-sdk` or `@kassis/addon-ui`: the host serves those modules, and they are not packages this addon installs. Do not import `server/` or `@/features`. The `@kassis/*` versions in `package.json` are `__KIT_VERSION__` until `init` or the kit release fills in the current kit version.

`npm install` reads the public `@kassis` packages from npmjs.com. No token is needed. `.npmrc` pins the `@kassis` scope to that registry.
