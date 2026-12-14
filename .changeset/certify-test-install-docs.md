---
'@kassis/addon-cli': patch
---

The CLI reference now says that `kassis-addon test` runs `npm install` when `node_modules` is missing, then runs `node --experimental-strip-types --test`. It also notes that `certify` runs `test` after `build`, so the first `certify` on a fresh addon records a failed build.
