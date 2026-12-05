# `sap.ui.table.Column` → `Ui5TableColumn`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5TableColumnMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5TableColumn.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Element`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width` |
| `minWidth` | `int` | `0` | prop `minWidth` |
| `flexible` (deprecated since 1.44) | `boolean` | `true` | prop `flexible` |
| `resizable` | `boolean` | `true` | prop `resizable` |
| `hAlign` | `sap.ui.core.HorizontalAlign` | `'Begin'` | prop `hAlign` |
| `sorted` (deprecated since 1.120) | `boolean` | `false` | prop `sorted` |
| `sortOrder` | `sap.ui.core.SortOrder` | `'None'` | prop `sortOrder` |
| `sortProperty` | `string` | `''` | prop `sortProperty` |
| `filtered` | `boolean` | `false` | prop `filtered` |
| `filterProperty` | `string` | `''` | prop `filterProperty` |
| `filterValue` | `string` | `''` | prop `filterValue` |
| `filterOperator` | `string` | `''` | prop `filterOperator` |
| `defaultFilterOperator` | `string` | `''` | prop `defaultFilterOperator` |
| `filterType` | `any` | `null` | prop `filterType` |
| `grouped` (deprecated since 1.118) | `boolean` | `false` | prop `grouped` |
| `visible` | `boolean` | `true` | prop `visible` |
| `name` | `string` | `''` | prop `name` |
| `showFilterMenuEntry` | `boolean` | `true` | prop `showFilterMenuEntry` |
| `showSortMenuEntry` | `boolean` | `true` | prop `showSortMenuEntry` |
| `headerSpan` | `any` | `1` | prop `headerSpan` |
| `autoResizable` | `boolean` | `false` | prop `autoResizable` |

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `label` | `sap.ui.core.Control` | 0..1 | prop `label`; ref API `getLabel()` / `setLabel()` |
| `multiLabels` | `sap.ui.core.Control` | 0..n | prop `multiLabels`; ref API `getMultiLabels()`, `addMultiLabel()`, `insertMultiLabel()`, `removeMultiLabel()` |
| `template` | `sap.ui.core.Control` | 0..1 | prop `template`; ref API `getTemplate()` / `setTemplate()` |
| `menu` | `sap.ui.unified.Menu` | 0..1 | prop `menu`; ref API `getMenu()` / `setMenu()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `headerMenu` | `sap.ui.core.IColumnHeaderMenu` | 0..1 | prop `headerMenu` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `columnMenuOpen` (preventable) | `menu` | emit `columnMenuOpen`; ref API `attachColumnMenuOpen()` / `detachColumnMenuOpen()` |

## Methods

All 187 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5TableColumnPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
