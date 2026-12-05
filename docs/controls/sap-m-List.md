# `sap.m.List` → `Ui5List`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ListMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5List.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.ListBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Solid'` | prop `backgroundDesign`, `v-model:backgroundDesign` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked`, `v-model:blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds`, `v-model:fieldGroupIds` |
| `inset` | `boolean` | `false` | prop `inset`, `v-model:inset` |
| `headerText` | `string` | `''` | prop `headerText`, `v-model:headerText` |
| `headerLevel` | `sap.ui.core.TitleLevel` | `'Auto'` | prop `headerLevel`, `v-model:headerLevel` |
| `headerDesign` (deprecated since 1.16) | `sap.m.ListHeaderDesign` | `'Standard'` | prop `headerDesign`, `v-model:headerDesign` |
| `footerText` | `string` | `''` | prop `footerText`, `v-model:footerText` |
| `mode` | `sap.m.ListMode` | `'None'` | prop `mode`, `v-model:mode` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width`, `v-model:width` |
| `includeItemInSelection` | `boolean` | `false` | prop `includeItemInSelection`, `v-model:includeItemInSelection` |
| `showUnread` | `boolean` | `false` | prop `showUnread`, `v-model:showUnread` |
| `noDataText` | `string` | `''` | prop `noDataText`, `v-model:noDataText` |
| `showNoData` | `boolean` | `true` | prop `showNoData`, `v-model:showNoData` |
| `enableBusyIndicator` | `boolean` | `true` | prop `enableBusyIndicator`, `v-model:enableBusyIndicator` |
| `modeAnimationOn` | `boolean` | `true` | prop `modeAnimationOn`, `v-model:modeAnimationOn` |
| `showSeparators` | `sap.m.ListSeparators` | `'All'` | prop `showSeparators`, `v-model:showSeparators` |
| `swipeDirection` | `sap.m.SwipeDirection` | `'Both'` | prop `swipeDirection`, `v-model:swipeDirection` |
| `growing` | `boolean` | `false` | prop `growing`, `v-model:growing` |
| `growingThreshold` | `int` | `20` | prop `growingThreshold`, `v-model:growingThreshold` |
| `growingTriggerText` | `string` | `''` | prop `growingTriggerText`, `v-model:growingTriggerText` |
| `growingScrollToLoad` | `boolean` | `false` | prop `growingScrollToLoad`, `v-model:growingScrollToLoad` |
| `growingDirection` | `sap.m.ListGrowingDirection` | `'Downwards'` | prop `growingDirection`, `v-model:growingDirection` |
| `rememberSelections` | `boolean` | `true` | prop `rememberSelections`, `v-model:rememberSelections` |
| `keyboardMode` | `sap.m.ListKeyboardMode` | `'Navigation'` | prop `keyboardMode`, `v-model:keyboardMode` |
| `sticky` | `sap.m.Sticky[]` | `[]` | prop `sticky`, `v-model:sticky` |
| `multiSelectMode` | `sap.m.MultiSelectMode` | `'Default'` | prop `multiSelectMode`, `v-model:multiSelectMode` |
| `itemActionCount` | `int` | `-1` | prop `itemActionCount`, `v-model:itemActionCount` |
| `formsMode` | `boolean` | `false` | prop `formsMode`, `v-model:formsMode` |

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
| `swipeContent` | `sap.ui.core.Control` | 0..1 | slot `swipeContent`; prop `swipeContent`; ref API `getSwipeContent()` / `setSwipeContent()` |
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
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `validationSuccess`; ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `validationError`; ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `parseError`; ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `formatError`; ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | emit `modelContextChange`; ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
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

## Methods

All 282 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ListPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
