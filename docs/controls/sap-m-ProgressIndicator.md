# `sap.m.ProgressIndicator` → `Ui5ProgressIndicator`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ProgressIndicatorMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ProgressIndicator.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `enabled` (deprecated since 1.130) | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `state` | `sap.ui.core.ValueState` | `'None'` | prop `state`, `v-model:state` |
| `displayValue` | `string` | `''` | prop `displayValue`, `v-model:displayValue` |
| `percentValue` | `float` | `0` | prop `percentValue`, `v-model:percentValue` |
| `showValue` | `boolean` | `true` | prop `showValue`, `v-model:showValue` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width`, `v-model:width` |
| `height` | `sap.ui.core.CSSSize` | `''` | prop `height`, `v-model:height` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection`, `v-model:textDirection` |
| `displayOnly` | `boolean` | `false` | prop `displayOnly`, `v-model:displayOnly` |
| `displayAnimation` | `boolean` | `true` | prop `displayAnimation`, `v-model:displayAnimation` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |

## Methods

All 172 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ProgressIndicatorPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
