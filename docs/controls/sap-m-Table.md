# `sap.m.Table` → `Ui5ResponsiveTable`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ResponsiveTableMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ResponsiveTable.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.ListBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Translucent'` | prop `backgroundDesign`, `v-model:backgroundDesign` |
| `fixedLayout` | `any` | `true` | prop `fixedLayout`, `v-model:fixedLayout` |
| `showOverlay` | `boolean` | `false` | prop `showOverlay`, `v-model:showOverlay` |
| `alternateRowColors` | `boolean` | `false` | prop `alternateRowColors`, `v-model:alternateRowColors` |
| `popinLayout` | `sap.m.PopinLayout` | `'Block'` | prop `popinLayout`, `v-model:popinLayout` |
| `contextualWidth` | `string` | `'Inherit'` | prop `contextualWidth`, `v-model:contextualWidth` |
| `autoPopinMode` | `boolean` | `false` | prop `autoPopinMode`, `v-model:autoPopinMode` |
| `hiddenInPopin` | `sap.ui.core.Priority[]` | `null` | prop `hiddenInPopin`, `v-model:hiddenInPopin` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | ref API `getVisible()` / `setVisible()` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `inset` | `boolean` | `false` | prop `inset`, `v-model:inset` |
| `headerText` | `string` | `''` | prop `headerText`, `v-model:headerText` |
| `headerLevel` | `sap.ui.core.TitleLevel` | `'Auto'` | prop `headerLevel`, `v-model:headerLevel` |
| `headerDesign` (deprecated since 1.16) | `sap.m.ListHeaderDesign` | `'Standard'` | ref API `getHeaderDesign()` / `setHeaderDesign()` |
| `footerText` | `string` | `''` | prop `footerText`, `v-model:footerText` |
| `mode` | `sap.m.ListMode` | `'None'` | ref API `getMode()` / `setMode()` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width`, `v-model:width` |
| `includeItemInSelection` | `boolean` | `false` | ref API `getIncludeItemInSelection()` / `setIncludeItemInSelection()` |
| `showUnread` | `boolean` | `false` | ref API `getShowUnread()` / `setShowUnread()` |
| `noDataText` | `string` | `''` | prop `noDataText`, `v-model:noDataText` |
| `showNoData` | `boolean` | `true` | prop `showNoData`, `v-model:showNoData` |
| `enableBusyIndicator` | `boolean` | `true` | ref API `getEnableBusyIndicator()` / `setEnableBusyIndicator()` |
| `modeAnimationOn` | `boolean` | `true` | ref API `getModeAnimationOn()` / `setModeAnimationOn()` |
| `showSeparators` | `sap.m.ListSeparators` | `'All'` | prop `showSeparators`, `v-model:showSeparators` |
| `swipeDirection` | `sap.m.SwipeDirection` | `'Both'` | ref API `getSwipeDirection()` / `setSwipeDirection()` |
| `growing` | `boolean` | `false` | ref API `getGrowing()` / `setGrowing()` |
| `growingThreshold` | `int` | `20` | prop `growingThreshold` |
| `growingTriggerText` | `string` | `''` | ref API `getGrowingTriggerText()` / `setGrowingTriggerText()` |
| `growingScrollToLoad` | `boolean` | `false` | ref API `getGrowingScrollToLoad()` / `setGrowingScrollToLoad()` |
| `growingDirection` | `sap.m.ListGrowingDirection` | `'Downwards'` | ref API `getGrowingDirection()` / `setGrowingDirection()` |
| `rememberSelections` | `boolean` | `true` | ref API `getRememberSelections()` / `setRememberSelections()` |
| `keyboardMode` | `sap.m.ListKeyboardMode` | `'Navigation'` | ref API `getKeyboardMode()` / `setKeyboardMode()` |
| `sticky` | `sap.m.Sticky[]` | `[]` | ref API `getSticky()` / `setSticky()` |
| `multiSelectMode` | `sap.m.MultiSelectMode` | `'Default'` | ref API `getMultiSelectMode()` / `setMultiSelectMode()` |
| `itemActionCount` | `int` | `-1` | ref API `getItemActionCount()` / `setItemActionCount()` |
| `formsMode` | `boolean` | `false` | ref API `getFormsMode()` / `setFormsMode()` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.m.ListItemBase` | 0..n | ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |
| `swipeContent` | `sap.ui.core.Control` | 0..1 | ref API `getSwipeContent()` / `setSwipeContent()` |
| `headerToolbar` | `sap.m.Toolbar` | 0..1 | slot `headerToolbar`; ref API `getHeaderToolbar()` / `setHeaderToolbar()` |
| `infoToolbar` | `sap.m.Toolbar` | 0..1 | slot `infoToolbar`; ref API `getInfoToolbar()` / `setInfoToolbar()` |
| `contextMenu` | `sap.ui.core.IContextMenu` | 0..1 | ref API `getContextMenu()` / `setContextMenu()` |
| `noData` | `sap.ui.core.Control` | 0..1 | slot `noData`; ref API `getNoData()` / `setNoData()` |
| `columns` | `sap.m.Column` | 0..n | prop `columns`; ref API `getColumns()`, `addColumn()`, `insertColumn()`, `removeColumn()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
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
| `select` | `listItem` | emit `select`; ref API `attachSelect()` / `detachSelect()` |
| `selectionChange` | `listItem`, `listItems`, `selected`, `selectAll` | emit `selectionChange`; ref API `attachSelectionChange()` / `detachSelectionChange()` |
| `delete` | `listItem` | emit `delete`; ref API `attachDelete()` / `detachDelete()` |
| `swipe` | `listItem`, `swipeContent`, `srcControl`, `swipeDirection` | emit `swipe`; ref API `attachSwipe()` / `detachSwipe()` |
| `growingStarted` | `actual`, `total` | emit `growingStarted`; ref API `attachGrowingStarted()` / `detachGrowingStarted()` |
| `growingFinished` | `actual`, `total` | emit `growingFinished`; ref API `attachGrowingFinished()` / `detachGrowingFinished()` |
| `itemPress` | `listItem`, `srcControl` | emit `itemPress`; ref API `attachItemPress()` / `detachItemPress()` |
| `beforeOpenContextMenu` | `listItem` | emit `beforeOpenContextMenu`; ref API `attachBeforeOpenContextMenu()` / `detachBeforeOpenContextMenu()` |
| `itemActionPress` | `action`, `listItem` | emit `itemActionPress`; ref API `attachItemActionPress()` / `detachItemActionPress()` |
| `updateStarted` | `reason`, `actual`, `total` | emit `updateStarted`; ref API `attachUpdateStarted()` / `detachUpdateStarted()` |
| `updateFinished` | `reason`, `actual`, `total` | emit `updateFinished`; ref API `attachUpdateFinished()` / `detachUpdateFinished()` |
| `paste` (preventable) | `data` | emit `paste`; ref API `attachPaste()` / `detachPaste()` |
| `popinChanged` | `hasPopin`, `visibleInPopin`, `hiddenInPopin` | emit `popinChanged`; ref API `attachPopinChanged()` / `detachPopinChanged()` |

## Methods

All 305 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ResponsiveTablePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
- Rows are ListBase items rendered as `<tr>`; after `setShowOverlay(false)` focus returns to the table and ListBase item navigation forwards it to a row.
- The SAPUI5 "Products" demo is a sample app: `src/samples/ResponsiveTableProductsSample.vue`.
