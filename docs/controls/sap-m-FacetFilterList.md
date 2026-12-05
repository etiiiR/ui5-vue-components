# `sap.m.FacetFilterList` → `Ui5FacetFilterList`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5FacetFilterListMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5FacetFilterList.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.List`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `wordWrap` | `boolean` | `false` | prop `wordWrap`, `v-model:wordWrap` |
| `multiSelect` (deprecated) | `boolean` | `true` | prop `multiSelect`, `v-model:multiSelect` |
| `active` | `boolean` | `true` | prop `active`, `v-model:active` |
| `enableCaseInsensitiveSearch` | `boolean` | `false` | prop `enableCaseInsensitiveSearch`, `v-model:enableCaseInsensitiveSearch` |
| `allCount` | `int` | `0` | prop `allCount`, `v-model:allCount` |
| `sequence` | `int` | `-1` | prop `sequence`, `v-model:sequence` |
| `key` | `string` | `''` | ref API `getKey()` / `setKey()` |
| `showRemoveFacetIcon` | `boolean` | `true` | prop `showRemoveFacetIcon`, `v-model:showRemoveFacetIcon` |
| `retainListSequence` | `boolean` | `false` | prop `retainListSequence`, `v-model:retainListSequence` |
| `dataType` | `sap.m.FacetFilterListDataType` | `'String'` | prop `dataType`, `v-model:dataType` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked` |
| `busy` | `boolean` | `false` | prop `busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds` |
| `inset` | `boolean` | `false` | prop `inset` |
| `headerText` | `string` | `''` | prop `headerText` |
| `headerLevel` | `sap.ui.core.TitleLevel` | `'Auto'` | prop `headerLevel` |
| `headerDesign` (deprecated since 1.16) | `sap.m.ListHeaderDesign` | `'Standard'` | prop `headerDesign` |
| `footerText` | `string` | `''` | prop `footerText` |
| `mode` | `sap.m.ListMode` | `'None'` | prop `mode`, `v-model:mode` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width` |
| `includeItemInSelection` | `boolean` | `false` | prop `includeItemInSelection` |
| `showUnread` | `boolean` | `false` | prop `showUnread` |
| `noDataText` | `string` | `''` | prop `noDataText` |
| `showNoData` | `boolean` | `true` | prop `showNoData` |
| `enableBusyIndicator` | `boolean` | `true` | prop `enableBusyIndicator` |
| `modeAnimationOn` | `boolean` | `true` | prop `modeAnimationOn` |
| `showSeparators` | `sap.m.ListSeparators` | `'All'` | prop `showSeparators` |
| `swipeDirection` | `sap.m.SwipeDirection` | `'Both'` | prop `swipeDirection` |
| `growing` | `boolean` | `false` | prop `growing` |
| `growingThreshold` | `int` | `20` | prop `growingThreshold` |
| `growingTriggerText` | `string` | `''` | prop `growingTriggerText` |
| `growingScrollToLoad` | `boolean` | `false` | prop `growingScrollToLoad` |
| `growingDirection` | `sap.m.ListGrowingDirection` | `'Downwards'` | prop `growingDirection` |
| `rememberSelections` | `boolean` | `true` | prop `rememberSelections` |
| `keyboardMode` | `sap.m.ListKeyboardMode` | `'Navigation'` | prop `keyboardMode` |
| `sticky` | `sap.m.Sticky[]` | `[]` | prop `sticky` |
| `multiSelectMode` | `sap.m.MultiSelectMode` | `'Default'` | prop `multiSelectMode` |
| `itemActionCount` | `int` | `-1` | prop `itemActionCount` |
| `formsMode` | `boolean` | `false` | prop `formsMode` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Solid'` | prop `backgroundDesign` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | prop `dependents`; ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.m.ListItemBase` | 0..n | prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |
| `swipeContent` | `sap.ui.core.Control` | 0..1 | prop `swipeContent`; ref API `getSwipeContent()` / `setSwipeContent()` |
| `headerToolbar` | `sap.m.Toolbar` | 0..1 | slot `headerToolbar`; prop `headerToolbar`; ref API `getHeaderToolbar()` / `setHeaderToolbar()` |
| `infoToolbar` | `sap.m.Toolbar` | 0..1 | slot `infoToolbar`; prop `infoToolbar`; ref API `getInfoToolbar()` / `setInfoToolbar()` |
| `contextMenu` | `sap.ui.core.IContextMenu` | 0..1 | prop `contextMenu`; ref API `getContextMenu()` / `setContextMenu()` |
| `noData` | `sap.ui.core.Control` | 0..1 | slot `noData`; prop `noData`; ref API `getNoData()` / `setNoData()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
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
| `select` | `listItem` | ref API `attachSelect()` / `detachSelect()` |
| `selectionChange` | `listItem`, `listItems`, `selected`, `selectAll` | ref API `attachSelectionChange()` / `detachSelectionChange()` |
| `delete` | `listItem` | ref API `attachDelete()` / `detachDelete()` |
| `swipe` | `listItem`, `swipeContent`, `srcControl`, `swipeDirection` | ref API `attachSwipe()` / `detachSwipe()` |
| `growingStarted` | `actual`, `total` | ref API `attachGrowingStarted()` / `detachGrowingStarted()` |
| `growingFinished` | `actual`, `total` | ref API `attachGrowingFinished()` / `detachGrowingFinished()` |
| `itemPress` | `listItem`, `srcControl` | ref API `attachItemPress()` / `detachItemPress()` |
| `beforeOpenContextMenu` | `listItem` | ref API `attachBeforeOpenContextMenu()` / `detachBeforeOpenContextMenu()` |
| `itemActionPress` | `action`, `listItem` | ref API `attachItemActionPress()` / `detachItemActionPress()` |
| `updateStarted` | `reason`, `actual`, `total` | ref API `attachUpdateStarted()` / `detachUpdateStarted()` |
| `updateFinished` | `reason`, `actual`, `total` | ref API `attachUpdateFinished()` / `detachUpdateFinished()` |
| `listOpen` (preventable) | — | emit `listOpen`; ref API `attachListOpen()` / `detachListOpen()` |
| `listClose` | `selectedItems`, `allSelected`, `selectedKeys` | emit `listClose`; ref API `attachListClose()` / `detachListClose()` |
| `search` (preventable) | `term` | emit `search`; ref API `attachSearch()` / `detachSearch()` |

## Methods

All 313 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5FacetFilterListPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
