# `sap.ui.table.Table` → `Ui5GridTable`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5GridTableMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5GridTable.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `width` | `sap.ui.core.CSSSize` | `'auto'` | prop `width`, `v-model:width` |
| `rowHeight` (deprecated since 1.119) | `int` | `0` | prop `rowHeight`, `v-model:rowHeight` |
| `columnHeaderHeight` | `int` | `0` | prop `columnHeaderHeight`, `v-model:columnHeaderHeight` |
| `columnHeaderVisible` | `boolean` | `true` | prop `columnHeaderVisible`, `v-model:columnHeaderVisible` |
| `visibleRowCount` (deprecated since 1.119) | `int` | `10` | prop `visibleRowCount`, `v-model:visibleRowCount` |
| `firstVisibleRow` | `int` | `0` | prop `firstVisibleRow`, `v-model:firstVisibleRow` |
| `selectionMode` | `sap.ui.table.SelectionMode` | `'MultiToggle'` | prop `selectionMode`, `v-model:selectionMode` |
| `selectionBehavior` | `sap.ui.table.SelectionBehavior` | `'RowSelector'` | prop `selectionBehavior`, `v-model:selectionBehavior` |
| `selectedIndex` (deprecated since 1.69) | `int` | `-1` | prop `selectedIndex`, `v-model:selectedIndex` |
| `editable` (deprecated since 1.115) | `boolean` | `true` | prop `editable`, `v-model:editable` |
| `navigationMode` (deprecated since 1.38) | `sap.ui.table.NavigationMode` | `'Scrollbar'` | prop `navigationMode`, `v-model:navigationMode` |
| `threshold` | `int` | `100` | prop `threshold`, `v-model:threshold` |
| `scrollThreshold` | `int` | `-1` | prop `scrollThreshold`, `v-model:scrollThreshold` |
| `showScrollHandle` | `sap.ui.table.ShowScrollHandle` | `'Default'` | prop `showScrollHandle`, `v-model:showScrollHandle` |
| `enableColumnReordering` | `boolean` | `true` | prop `enableColumnReordering`, `v-model:enableColumnReordering` |
| `enableGrouping` (deprecated since 1.118) | `boolean` | `false` | prop `enableGrouping`, `v-model:enableGrouping` |
| `showColumnVisibilityMenu` | `boolean` | `false` | prop `showColumnVisibilityMenu`, `v-model:showColumnVisibilityMenu` |
| `showNoData` | `boolean` | `true` | prop `showNoData`, `v-model:showNoData` |
| `visibleRowCountMode` (deprecated since 1.119) | `sap.ui.table.VisibleRowCountMode` | `'Fixed'` | prop `visibleRowCountMode`, `v-model:visibleRowCountMode` |
| `minAutoRowCount` (deprecated since 1.119) | `int` | `5` | prop `minAutoRowCount`, `v-model:minAutoRowCount` |
| `fixedColumnCount` | `int` | `0` | prop `fixedColumnCount`, `v-model:fixedColumnCount` |
| `fixedRowCount` (deprecated since 1.119) | `int` | `0` | prop `fixedRowCount`, `v-model:fixedRowCount` |
| `fixedBottomRowCount` (deprecated since 1.119) | `int` | `0` | prop `fixedBottomRowCount`, `v-model:fixedBottomRowCount` |
| `enableColumnFreeze` | `boolean` | `false` | prop `enableColumnFreeze`, `v-model:enableColumnFreeze` |
| `enableCellFilter` | `boolean` | `false` | prop `enableCellFilter`, `v-model:enableCellFilter` |
| `showOverlay` | `boolean` | `false` | prop `showOverlay`, `v-model:showOverlay` |
| `enableSelectAll` | `boolean` | `true` | prop `enableSelectAll`, `v-model:enableSelectAll` |
| `enableCustomFilter` | `boolean` | `false` | prop `enableCustomFilter`, `v-model:enableCustomFilter` |
| `enableBusyIndicator` | `boolean` | `false` | prop `enableBusyIndicator`, `v-model:enableBusyIndicator` |
| `rowActionCount` | `int` | `0` | prop `rowActionCount`, `v-model:rowActionCount` |
| `alternateRowColors` | `boolean` | `false` | prop `alternateRowColors`, `v-model:alternateRowColors` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked`, `v-model:blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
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
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `title` | `sap.ui.core.Control` | 0..1 | slot `title`; prop `title`; ref API `getTitle()` / `setTitle()` |
| `footer` | `sap.ui.core.Control` | 0..1 | slot `footer`; prop `footer`; ref API `getFooter()` / `setFooter()` |
| `toolbar` | `sap.ui.core.Toolbar` | 0..1 | slot `toolbar`; prop `toolbar`; ref API `getToolbar()` / `setToolbar()` |
| `extension` | `sap.ui.core.Control` | 0..n | slot `extension`; prop `extension`; ref API `getExtension()`, `addExtension()`, `insertExtension()`, `removeExtension()` |
| `columns` | `sap.ui.table.Column` | 0..n | default slot; ref API `getColumns()`, `addColumn()`, `insertColumn()`, `removeColumn()` |
| `rows` | `sap.ui.table.Row` | 0..n | prop `rows`; ref API `getRows()`, `addRow()`, `insertRow()`, `removeRow()` |
| `rowMode` | `sap.ui.table.rowmodes.RowMode` | 0..1 | prop `rowMode`; ref API `getRowMode()` / `setRowMode()` |
| `noData` | `sap.ui.core.Control` | 0..1 | slot `noData`; prop `noData`; ref API `getNoData()` / `setNoData()` |
| `rowActionTemplate` | `sap.ui.table.RowAction` | 0..1 | prop `rowActionTemplate`; ref API `getRowActionTemplate()` / `setRowActionTemplate()` |
| `rowSettingsTemplate` | `sap.ui.table.RowSettings` | 0..1 | prop `rowSettingsTemplate`; ref API `getRowSettingsTemplate()` / `setRowSettingsTemplate()` |
| `contextMenu` | `sap.ui.core.IContextMenu` | 0..1 | prop `contextMenu`; ref API `getContextMenu()` / `setContextMenu()` |
| `plugins` | `sap.ui.table.plugins.SelectionPlugin` | 0..n | prop `plugins`; ref API `getPlugins()`, `addPlugin()`, `insertPlugin()`, `removePlugin()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `groupBy` | `sap.ui.table.Column` | 0..1 | prop `groupBy` (control IDs) |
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
| `rowSelectionChange` | `rowIndex`, `rowContext`, `rowIndices`, `selectAll`, `userInteraction` | emit `rowSelectionChange`; ref API `attachRowSelectionChange()` / `detachRowSelectionChange()` |
| `columnSelect` (preventable) | `column` | emit `columnSelect`; ref API `attachColumnSelect()` / `detachColumnSelect()` |
| `columnResize` (preventable) | `column`, `width` | emit `columnResize`; ref API `attachColumnResize()` / `detachColumnResize()` |
| `columnMove` (preventable) | `column`, `newPos` | emit `columnMove`; ref API `attachColumnMove()` / `detachColumnMove()` |
| `sort` (preventable) | `column`, `sortOrder`, `columnAdded` | emit `sort`; ref API `attachSort()` / `detachSort()` |
| `filter` (preventable) | `column`, `value` | emit `filter`; ref API `attachFilter()` / `detachFilter()` |
| `group` (preventable) | `column` | emit `group`; ref API `attachGroup()` / `detachGroup()` |
| `columnVisibility` (preventable) | `column`, `newVisible` | emit `columnVisibility`; ref API `attachColumnVisibility()` / `detachColumnVisibility()` |
| `cellClick` (preventable) | `cellControl`, `cellDomRef`, `rowIndex`, `columnIndex`, `columnId`, `rowBindingContext` | emit `cellClick`; ref API `attachCellClick()` / `detachCellClick()` |
| `cellContextmenu` (preventable) | `cellControl`, `cellDomRef`, `rowIndex`, `columnIndex`, `columnId`, `rowBindingContext` | emit `cellContextmenu`; ref API `attachCellContextmenu()` / `detachCellContextmenu()` |
| `beforeOpenContextMenu` (preventable) | `rowIndex`, `columnIndex`, `contextMenu` | emit `beforeOpenContextMenu`; ref API `attachBeforeOpenContextMenu()` / `detachBeforeOpenContextMenu()` |
| `columnFreeze` (preventable) | `column` | emit `columnFreeze`; ref API `attachColumnFreeze()` / `detachColumnFreeze()` |
| `customFilter` | `column`, `value` | emit `customFilter`; ref API `attachCustomFilter()` / `detachCustomFilter()` |
| `firstVisibleRowChanged` | `firstVisibleRow` | emit `firstVisibleRowChanged`; ref API `attachFirstVisibleRowChanged()` / `detachFirstVisibleRowChanged()` |
| `busyStateChanged` | `busy` | emit `busyStateChanged`; ref API `attachBusyStateChanged()` / `detachBusyStateChanged()` |
| `paste` (preventable) | `data` | emit `paste`; ref API `attachPaste()` / `detachPaste()` |
| `rowsUpdated` | — | emit `rowsUpdated`; ref API `attachRowsUpdated()` / `detachRowsUpdated()` |

## Methods

All 334 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5GridTablePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
- Prototype-only helpers that are not part of the documented public API (`refreshRows`, `updateRows`, `invalidateRowsAggregation`, …) are intentionally not exposed.
