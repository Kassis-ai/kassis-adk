---
"@kassis/addon-api": minor
"@kassis/addon-testkit": minor
---

`@kassis/host-sdk` declares what an addon-owned Studio widget needs from the host, so widgets can move out of Kassis core. Widget components get `AddonWidgetRenderProps`. Case View context: `useCaseViewActions`, `useCaseViewRedaction`, `useCaseExtractionOptional`, `CaseExtractionOverview` and `CaseNetworkGraphCard`. Directory: `User.me()` and `WatchList.filter()`. Market data: `marketDataAPI`, a read-only client for the Market Data Core routes. UI and helpers: `Slider`, `BufferedInput`, `BufferedTextarea`, `cn`, `getRiskBadgeClass`, `getSeverityBadgeClass`, `sanitizeHttpUrl` and `logger`. `AddonWidgetPropertiesProps` moves to the same module as the render props. Host conformance requires every new runtime name in the `@kassis/host-sdk` export list.
