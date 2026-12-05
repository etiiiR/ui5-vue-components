# `sap.m.Panel` → `Ui5Panel`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5PanelMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Panel.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `headerText` | `string` | `''` | prop `headerText`, `v-model:headerText` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width`, `v-model:width` |
| `height` | `sap.ui.core.CSSSize` | `'auto'` | prop `height`, `v-model:height` |
| `expandable` | `boolean` | `false` | prop `expandable`, `v-model:expandable` |
| `expanded` | `boolean` | `false` | prop `expanded`, `v-model:expanded` |
| `expandAnimation` | `boolean` | `true` | prop `expandAnimation` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Translucent'` | prop `backgroundDesign`, `v-model:backgroundDesign` |
| `accessibleRole` | `sap.m.PanelAccessibleRole` | `'Form'` | prop `accessibleRole`, `v-model:accessibleRole` |
| `stickyHeader` | `boolean` | `false` | prop `stickyHeader`, `v-model:stickyHeader` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | ref API `getVisible()` / `setVisible()` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `content` | `sap.ui.core.Control` | 0..n | default slot; ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |
| `headerToolbar` | `sap.m.Toolbar` | 0..1 | slot `headerToolbar`; ref API `getHeaderToolbar()` / `setHeaderToolbar()` |
| `infoToolbar` | `sap.m.Toolbar` | 0..1 | slot `infoToolbar`; ref API `getInfoToolbar()` / `setInfoToolbar()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `expand` | `expand`, `triggeredByInteraction` | emit `expand`; ref API `attachExpand()` / `detachExpand()` |

## Methods

All 178 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5PanelPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
