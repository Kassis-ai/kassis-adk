---
"@kassis/addon-api": minor
"@kassis/addon-testkit": minor
---

Studio widgets can declare Bento layout hints and the process domains they belong to. `AddonWidgetDefinition` adds `layout` (`defaultSpan`, `minSpan`, `aspectRatio`, `placementHint`, `hasOwnHeader`) and `domains`. Both are optional, so existing widgets keep working. `AddonWidgetRegistry.registerWidget` takes an optional third argument, a lazy properties panel component that Studio renders with `AddonWidgetPropertiesProps`. Host conformance adds `ui-registration.widget-layout`: the host catalog must list every layout hint under `widgets.layoutHints` and set `widgets.domains` to `true`.
