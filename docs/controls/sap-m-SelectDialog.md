# `sap.m.SelectDialog` → `Ui5SelectDialog`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5SelectDialogMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5SelectDialog.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.SelectDialogBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `noDataText` | `string` | `''` | prop `noDataText`, `v-model:noDataText` |
| `multiSelect` | `boolean` | `false` | prop `multiSelect`, `v-model:multiSelect` |
| `growingThreshold` | `int` | `0` | prop `growingThreshold`, `v-model:growingThreshold` |
| `growing` | `boolean` | `true` | prop `growing`, `v-model:growing` |
| `contentWidth` | `sap.ui.core.CSSSize` | `''` | prop `contentWidth`, `v-model:contentWidth` |
| `rememberSelections` | `boolean` | `false` | prop `rememberSelections`, `v-model:rememberSelections` |
| `contentHeight` | `sap.ui.core.CSSSize` | `''` | prop `contentHeight`, `v-model:contentHeight` |
| `showClearButton` | `boolean` | `false` | prop `showClearButton`, `v-model:showClearButton` |
| `confirmButtonText` | `string` | `''` | prop `confirmButtonText`, `v-model:confirmButtonText` |
| `draggable` | `boolean` | `false` | prop `draggable`, `v-model:draggable` |
| `resizable` | `boolean` | `false` | prop `resizable`, `v-model:resizable` |
| `titleAlignment` | `sap.m.TitleAlignment` | `'Auto'` | prop `titleAlignment`, `v-model:titleAlignment` |
| `searchPlaceholder` | `string` | `''` | prop `searchPlaceholder`, `v-model:searchPlaceholder` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | ref API `getVisible()` / `setVisible()` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `initialFocus` | `sap.m.SelectDialogInitialFocus` | `'List'` | prop `initialFocus`, `v-model:initialFocus` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.m.ListItemBase` | 0..n | prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |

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
| `updateStarted` | `reason`, `actual`, `total` | emit `updateStarted`; ref API `attachUpdateStarted()` / `detachUpdateStarted()` |
| `updateFinished` | `reason`, `actual`, `total` | emit `updateFinished`; ref API `attachUpdateFinished()` / `detachUpdateFinished()` |
| `selectionChange` | `listItem`, `listItems`, `selected`, `selectAll` | emit `selectionChange`; ref API `attachSelectionChange()` / `detachSelectionChange()` |
| `confirm` | `selectedItem`, `selectedItems`, `selectedContexts` | emit `confirm`; ref API `attachConfirm()` / `detachConfirm()` |
| `search` | `value`, `itemsBinding`, `clearButtonPressed` | emit `search`; ref API `attachSearch()` / `detachSearch()` |
| `liveChange` | `value`, `itemsBinding` | emit `liveChange`; ref API `attachLiveChange()` / `detachLiveChange()` |
| `cancel` | — | emit `cancel`; ref API `attachCancel()` / `detachCancel()` |

## Methods

All 207 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5SelectDialogPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
