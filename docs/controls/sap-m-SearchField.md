# `sap.m.SearchField` → `Ui5SearchField`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5SearchFieldMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5SearchField.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `value` | `string` | `''` | prop `value`, `v-model:value` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `maxLength` | `int` | `0` | prop `maxLength`, `v-model:maxLength` |
| `placeholder` | `string` | `''` | prop `placeholder`, `v-model:placeholder` |
| `showMagnifier` (deprecated since 1.16) | `boolean` | `true` | prop `showMagnifier`, `v-model:showMagnifier` |
| `showRefreshButton` | `boolean` | `false` | prop `showRefreshButton`, `v-model:showRefreshButton` |
| `refreshButtonTooltip` (deprecated since 1.110) | `string` | `''` | prop `refreshButtonTooltip`, `v-model:refreshButtonTooltip` |
| `showSearchButton` | `boolean` | `true` | prop `showSearchButton`, `v-model:showSearchButton` |
| `enableSuggestions` | `boolean` | `false` | prop `enableSuggestions`, `v-model:enableSuggestions` |
| `selectOnFocus` (deprecated since 1.38) | `boolean` | `true` | prop `selectOnFocus`, `v-model:selectOnFocus` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `suggestionItems` | `sap.m.SuggestionItem` | 0..n | prop `suggestionItems`; ref API `getSuggestionItems()`, `addSuggestionItem()`, `insertSuggestionItem()`, `removeSuggestionItem()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `ariaControls` | `sap.ui.core.Control` | 0..n | prop `ariaControls` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `search` | `query`, `suggestionItem`, `refreshButtonPressed`, `clearButtonPressed`, `searchButtonPressed`, `escPressed` | emit `search`; ref API `attachSearch()` / `detachSearch()` |
| `change` | `value` | emit `change`; ref API `attachChange()` / `detachChange()` |
| `liveChange` | `newValue` | emit `liveChange`; ref API `attachLiveChange()` / `detachLiveChange()` |
| `suggest` | `suggestValue` | emit `suggest`; ref API `attachSuggest()` / `detachSuggest()` |

## Methods

All 213 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5SearchFieldPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
