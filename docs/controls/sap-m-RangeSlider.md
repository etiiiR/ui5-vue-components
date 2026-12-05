# `sap.m.RangeSlider` → `Ui5RangeSlider`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5RangeSliderMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5RangeSlider.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width`, `v-model:width` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `name` | `string` | `''` | prop `name`, `v-model:name` |
| `min` | `float` | `0` | prop `min`, `v-model:min` |
| `max` | `float` | `100` | prop `max`, `v-model:max` |
| `step` | `float` | `1` | prop `step`, `v-model:step` |
| `progress` | `boolean` | `true` | prop `progress`, `v-model:progress` |
| `value` | `float` | `0` | prop `value`, `v-model:value` |
| `value2` | `float` | `100` | prop `value2`, `v-model:value2` |
| `range` | `float[]` | `[0,100]` | prop `range`, `v-model:range` |
| `showHandleTooltip` | `boolean` | `true` | prop `showHandleTooltip`, `v-model:showHandleTooltip` |
| `showAdvancedTooltip` | `boolean` | `false` | prop `showAdvancedTooltip`, `v-model:showAdvancedTooltip` |
| `inputsAsTooltips` | `boolean` | `false` | prop `inputsAsTooltips`, `v-model:inputsAsTooltips` |
| `enableTickmarks` | `boolean` | `false` | prop `enableTickmarks`, `v-model:enableTickmarks` |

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
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |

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
| `change` | `range` | emit `change`; ref API `attachChange()` / `detachChange()` |
| `liveChange` | `range` | emit `liveChange`; ref API `attachLiveChange()` / `detachLiveChange()` |

## Methods

All 178 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5RangeSliderPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
