# `sap.m.NotificationList` → `Ui5NotificationList`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5NotificationListMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5NotificationList.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.ListBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `inset` | `boolean` | `false` | ref API `getInset()` / `setInset()` |
| `headerText` | `string` | `''` | prop `headerText` |
| `headerLevel` | `sap.ui.core.TitleLevel` | `'Auto'` | ref API `getHeaderLevel()` / `setHeaderLevel()` |
| `headerDesign` (deprecated since 1.16) | `sap.m.ListHeaderDesign` | `'Standard'` | ref API `getHeaderDesign()` / `setHeaderDesign()` |
| `footerText` | `string` | `''` | prop `footerText` |
| `mode` | `sap.m.ListMode` | `'None'` | ref API `getMode()` / `setMode()` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | ref API `getWidth()` / `setWidth()` |
| `includeItemInSelection` | `boolean` | `false` | ref API `getIncludeItemInSelection()` / `setIncludeItemInSelection()` |
| `showUnread` | `boolean` | `false` | ref API `getShowUnread()` / `setShowUnread()` |
| `noDataText` | `string` | `''` | prop `noDataText` |
| `showNoData` | `boolean` | `true` | ref API `getShowNoData()` / `setShowNoData()` |
| `enableBusyIndicator` | `boolean` | `true` | ref API `getEnableBusyIndicator()` / `setEnableBusyIndicator()` |
| `modeAnimationOn` | `boolean` | `true` | ref API `getModeAnimationOn()` / `setModeAnimationOn()` |
| `showSeparators` | `sap.m.ListSeparators` | `'All'` | ref API `getShowSeparators()` / `setShowSeparators()` |
| `swipeDirection` | `sap.m.SwipeDirection` | `'Both'` | ref API `getSwipeDirection()` / `setSwipeDirection()` |
| `growing` | `boolean` | `false` | ref API `getGrowing()` / `setGrowing()` |
| `growingThreshold` | `int` | `20` | ref API `getGrowingThreshold()` / `setGrowingThreshold()` |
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
| `items` | `sap.m.ListItemBase` | 0..n | default slot; prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |
| `swipeContent` | `sap.ui.core.Control` | 0..1 | ref API `getSwipeContent()` / `setSwipeContent()` |
| `headerToolbar` | `sap.m.Toolbar` | 0..1 | ref API `getHeaderToolbar()` / `setHeaderToolbar()` |
| `infoToolbar` | `sap.m.Toolbar` | 0..1 | ref API `getInfoToolbar()` / `setInfoToolbar()` |
| `contextMenu` | `sap.ui.core.IContextMenu` | 0..1 | ref API `getContextMenu()` / `setContextMenu()` |
| `noData` | `sap.ui.core.Control` | 0..1 | ref API `getNoData()` / `setNoData()` |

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

## Methods

All 279 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5NotificationListPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
