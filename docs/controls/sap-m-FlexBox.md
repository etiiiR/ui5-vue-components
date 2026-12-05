# `sap.m.FlexBox` → `Ui5FlexBox`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5FlexBoxMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5FlexBox.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `height` | `sap.ui.core.CSSSize` | `''` | prop `height`, `v-model:height` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `displayInline` | `boolean` | `false` | prop `displayInline`, `v-model:displayInline` |
| `direction` | `sap.m.FlexDirection` | `'Row'` | prop `direction`, `v-model:direction` |
| `fitContainer` | `boolean` | `false` | prop `fitContainer`, `v-model:fitContainer` |
| `renderType` | `sap.m.FlexRendertype` | `'Div'` | prop `renderType`, `v-model:renderType` |
| `justifyContent` | `sap.m.FlexJustifyContent` | `'Start'` | prop `justifyContent`, `v-model:justifyContent` |
| `alignItems` | `sap.m.FlexAlignItems` | `'Stretch'` | prop `alignItems`, `v-model:alignItems` |
| `wrap` | `sap.m.FlexWrap` | `'NoWrap'` | prop `wrap`, `v-model:wrap` |
| `alignContent` | `sap.m.FlexAlignContent` | `'Stretch'` | prop `alignContent`, `v-model:alignContent` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Transparent'` | prop `backgroundDesign`, `v-model:backgroundDesign` |
| `gap` | `sap.ui.core.CSSGapShortHand` | `''` | prop `gap`, `v-model:gap` |
| `rowGap` | `sap.ui.core.CSSSize` | `''` | prop `rowGap`, `v-model:rowGap` |
| `columnGap` | `sap.ui.core.CSSSize` | `''` | prop `columnGap`, `v-model:columnGap` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds`, `v-model:fieldGroupIds` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.ui.core.Control` | 0..n | ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |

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
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |

## Methods

All 179 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5FlexBoxPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
