# `sap.m.MultiComboBox` → `Ui5MultiComboBox`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5MultiComboBoxMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5MultiComboBox.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.ComboBoxBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `selectedKeys` | `string[]` | `[]` | prop `selectedKeys`, `v-model:selectedKeys` |
| `showSelectAll` | `boolean` | `false` | prop `showSelectAll` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked` |
| `busy` | `boolean` | `false` | prop `busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds` |
| `value` | `string` | `''` | prop `value` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width` |
| `enabled` | `boolean` | `true` | prop `enabled` |
| `valueState` | `sap.ui.core.ValueState` | `'None'` | prop `valueState` |
| `name` | `string` | `''` | prop `name` |
| `placeholder` | `string` | `''` | prop `placeholder` |
| `editable` | `boolean` | `true` | prop `editable` |
| `valueStateText` | `string` | `''` | prop `valueStateText` |
| `showValueStateMessage` | `boolean` | `true` | prop `showValueStateMessage` |
| `textAlign` | `sap.ui.core.TextAlign` | `'Initial'` | prop `textAlign` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection` |
| `required` | `boolean` | `false` | prop `required` |
| `maxWidth` | `sap.ui.core.CSSSize` | `'100%'` | prop `maxWidth` |
| `showButton` | `boolean` | `true` | prop `showButton` |
| `showSecondaryValues` | `boolean` | `false` | prop `showSecondaryValues` |
| `showClearIcon` | `boolean` | `false` | prop `showClearIcon` |
| `maxPickerHeight` | `sap.ui.core.CSSSize` | `''` | prop `maxPickerHeight` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `formattedValueStateText` | `sap.m.FormattedText` | 0..1 | slot `formattedValueStateText`; prop `formattedValueStateText`; ref API `getFormattedValueStateText()` / `setFormattedValueStateText()` |
| `items` | `sap.ui.core.Item` | 0..n | prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
| `selectedItems` | `sap.ui.core.Item` | 0..n | prop `selectedItems` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `change` | `value` | ref API `attachChange()` / `detachChange()` |
| `loadItems` | — | emit `loadItems`; ref API `attachLoadItems()` / `detachLoadItems()` |
| `selectionChange` | `changedItem`, `changedItems`, `selected`, `selectAll` | emit `selectionChange`; ref API `attachSelectionChange()` / `detachSelectionChange()` |
| `selectionFinish` | `selectedItems` | emit `selectionFinish`; ref API `attachSelectionFinish()` / `detachSelectionFinish()` |

## Methods

All 244 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5MultiComboBoxPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
