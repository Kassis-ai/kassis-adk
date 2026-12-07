---
'@kassis/addon-cli': patch
---

Rung 2 and 3 scaffolds include `src/ui/host-modules.d.ts`, so `import … from '@kassis/host-sdk'` typechecks against the host contract in `@kassis/addon-api`. The host still serves that module at runtime.
