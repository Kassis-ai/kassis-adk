---
'@kassis/addon-cli': patch
---

A next-channel kit version is written into scaffold dependencies as an exact version. A caret range on `0.2.0-next-<sha>` also matches the stable `0.2.0` release, so `npm install` would skip the snapshot.
