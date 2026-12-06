# `sap.m.ObjectNumber` → `Ui5ObjectNumber`

Generated from the pinned SAPUI5 1.154 metadata (`packages/ui5-vue/src/ui5ObjectNumberMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ObjectNumber.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `number` | `string` | `''` | prop `number`, `v-model:number` |
| `numberUnit` (deprecated) | `string` | `''` | prop `numberUnit`, `v-model:numberUnit` |
| `emphasized` | `boolean` | `true` | prop `emphasized`, `v-model:emphasized` |
| `state` | `sap.ui.core.ValueState` | `'None'` | prop `state`, `v-model:state` |
| `unit` | `string` | `''` | prop `unit`, `v-model:unit` |
| `displayMode` | `sap.m.ObjectNumberDisplayMode` | `'Default'` | prop `displayMode`, `v-model:displayMode` |
| `maxPrecision` | `int` | `0` | prop `maxPrecision`, `v-model:maxPrecision` |
| `useSymbol` | `boolean` | `true` | prop `useSymbol`, `v-model:useSymbol` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection`, `v-model:textDirection` |
| `textAlign` | `sap.ui.core.TextAlign` | `'Begin'` | prop `textAlign`, `v-model:textAlign` |
| `active` | `boolean` | `false` | prop `active`, `v-model:active` |
| `reactiveAreaMode` | `sap.m.ReactiveAreaMode` | `'Inline'` | prop `reactiveAreaMode`, `v-model:reactiveAreaMode` |
| `inverted` | `boolean` | `false` | prop `inverted`, `v-model:inverted` |
| `emptyIndicatorMode` | `sap.m.EmptyIndicatorMode` | `'Off'` | prop `emptyIndicatorMode`, `v-model:emptyIndicatorMode` |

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
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `press` | — | emit `press`; ref API `attachPress()` / `detachPress()` |

## Methods

All 183 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ObjectNumberPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
