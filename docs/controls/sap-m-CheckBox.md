# `sap.m.CheckBox` → `Ui5CheckBox`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5CheckBoxMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5CheckBox.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `selected` | `boolean` | `false` | prop `selected`, `v-model:selected` |
| `partiallySelected` | `boolean` | `false` | prop `partiallySelected`, `v-model:partiallySelected` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `required` | `boolean` | `false` | prop `required`, `v-model:required` |
| `name` | `string` | `''` | prop `name`, `v-model:name` |
| `text` | `string` | `''` | prop `text`, `v-model:text` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection`, `v-model:textDirection` |
| `textAlign` | `sap.ui.core.TextAlign` | `'Begin'` | prop `textAlign`, `v-model:textAlign` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `useEntireWidth` | `boolean` | `false` | prop `useEntireWidth`, `v-model:useEntireWidth` |
| `activeHandling` | `boolean` | `true` | prop `activeHandling`, `v-model:activeHandling` |
| `editable` | `boolean` | `true` | prop `editable`, `v-model:editable` |
| `valueState` | `sap.ui.core.ValueState` | `'None'` | prop `valueState`, `v-model:valueState` |
| `displayOnly` | `boolean` | `false` | prop `displayOnly`, `v-model:displayOnly` |
| `wrapping` | `boolean` | `false` | prop `wrapping`, `v-model:wrapping` |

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
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `select` | `selected` | emit `select`; ref API `attachSelect()` / `detachSelect()` |

## Methods

All 191 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5CheckBoxPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
