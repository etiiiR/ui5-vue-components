# `sap.m.Input` → `Ui5Input`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5InputMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Input.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.InputBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `type` | `sap.m.InputType` | `'Text'` | prop `type` |
| `maxLength` | `int` | `0` | prop `maxLength` |
| `dateFormat` (deprecated since 1.9.1) | `string` | `'YYYY-MM-dd'` | prop `dateFormat` |
| `showValueHelp` | `boolean` | `false` | prop `showValueHelp` |
| `valueHelpIconSrc` | `sap.ui.core.URI` | `'sap-icon://value-help'` | prop `valueHelpIconSrc` |
| `showSuggestion` | `boolean` | `false` | prop `showSuggestion` |
| `valueHelpOnly` (deprecated since 1.119) | `boolean` | `false` | prop `valueHelpOnly` |
| `filterSuggests` | `boolean` | `true` | prop `filterSuggests` |
| `maxSuggestionWidth` | `sap.ui.core.CSSSize` | `''` | prop `maxSuggestionWidth` |
| `startSuggestion` | `int` | `1` | prop `startSuggestion` |
| `showTableSuggestionValueHelp` | `boolean` | `true` | prop `showTableSuggestionValueHelp` |
| `description` | `string` | `''` | prop `description` |
| `descriptionAlign` | `sap.m.InputDescriptionAlign` | `'Start'` | prop `descriptionAlign` |
| `fieldWidth` | `sap.ui.core.CSSSize` | `'50%'` | prop `fieldWidth` |
| `valueLiveUpdate` | `boolean` | `false` | prop `valueLiveUpdate` |
| `selectedKey` | `string` | `''` | prop `selectedKey` |
| `textFormatMode` | `sap.m.InputTextFormatMode` | `'Value'` | prop `textFormatMode` |
| `textFormatter` | `function` | `null` | prop `textFormatter` |
| `suggestionRowValidator` | `function` | `null` | prop `suggestionRowValidator` |
| `enableSuggestionsHighlighting` | `boolean` | `true` | prop `enableSuggestionsHighlighting` |
| `enableTableAutoPopinMode` | `boolean` | `false` | prop `enableTableAutoPopinMode` |
| `autocomplete` | `boolean` | `true` | prop `autocomplete` |
| `showClearIcon` | `boolean` | `false` | prop `showClearIcon` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked` |
| `busy` | `boolean` | `false` | prop `busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds` |
| `value` | `string` | `''` | prop `value`, `v-model:value` |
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
| `suggestionItems` | `sap.ui.core.Item` | 0..n | prop `suggestionItems`; ref API `getSuggestionItems()`, `addSuggestionItem()`, `insertSuggestionItem()`, `removeSuggestionItem()` |
| `suggestionColumns` | `sap.m.Column` | 0..n | prop `suggestionColumns`; ref API `getSuggestionColumns()`, `addSuggestionColumn()`, `insertSuggestionColumn()`, `removeSuggestionColumn()` |
| `suggestionRows` | `sap.m.ITableItem` | 0..n | prop `suggestionRows`; ref API `getSuggestionRows()`, `addSuggestionRow()`, `insertSuggestionRow()`, `removeSuggestionRow()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
| `selectedItem` | `sap.ui.core.Item` | 0..1 | ref API `getSelectedItem()` |
| `selectedRow` | `sap.m.ColumnListItem` | 0..1 | ref API `getSelectedRow()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `change` | `value` | emit `change`; ref API `attachChange()` / `detachChange()` |
| `liveChange` | `value`, `escPressed`, `previousValue` | emit `liveChange`; ref API `attachLiveChange()` / `detachLiveChange()` |
| `valueHelpRequest` | `fromSuggestions`, `fromKeyboard` | emit `valueHelpRequest`; ref API `attachValueHelpRequest()` / `detachValueHelpRequest()` |
| `suggest` | `suggestValue`, `suggestionColumns` | emit `suggest`; ref API `attachSuggest()` / `detachSuggest()` |
| `suggestionItemSelected` | `selectedItem`, `selectedRow` | emit `suggestionItemSelected`; ref API `attachSuggestionItemSelected()` / `detachSuggestionItemSelected()` |
| `submit` | `value` | emit `submit`; ref API `attachSubmit()` / `detachSubmit()` |

## Methods

All 305 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5InputPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
