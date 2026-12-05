# `sap.m.Column` → `Ui5Column`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ColumnMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Column.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Element`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `hAlign` | `sap.ui.core.TextAlign` | `'Begin'` | prop `hAlign`, `v-model:hAlign` |
| `vAlign` | `sap.ui.core.VerticalAlign` | `'Inherit'` | prop `vAlign`, `v-model:vAlign` |
| `styleClass` | `string` | `''` | prop `styleClass`, `v-model:styleClass` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `minScreenWidth` | `string` | `''` | prop `minScreenWidth`, `v-model:minScreenWidth` |
| `demandPopin` | `boolean` | `false` | prop `demandPopin`, `v-model:demandPopin` |
| `popinHAlign` (deprecated since 1.14) | `sap.ui.core.TextAlign` | `'Begin'` | prop `popinHAlign`, `v-model:popinHAlign` |
| `popinDisplay` | `sap.m.PopinDisplay` | `'Block'` | prop `popinDisplay`, `v-model:popinDisplay` |
| `mergeDuplicates` | `boolean` | `false` | prop `mergeDuplicates`, `v-model:mergeDuplicates` |
| `mergeFunctionName` | `string` | `'getText'` | prop `mergeFunctionName`, `v-model:mergeFunctionName` |
| `sortIndicator` | `sap.ui.core.SortOrder` | `'None'` | prop `sortIndicator`, `v-model:sortIndicator` |
| `importance` | `sap.ui.core.Priority` | `'None'` | prop `importance`, `v-model:importance` |
| `autoPopinWidth` | `float` | `8` | prop `autoPopinWidth`, `v-model:autoPopinWidth` |

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `header` | `sap.ui.core.Control` | 0..1 | prop `header`; ref API `getHeader()` / `setHeader()` |
| `footer` | `sap.ui.core.Control` | 0..1 | prop `footer`; ref API `getFooter()` / `setFooter()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
| `headerMenu` | `sap.ui.core.IColumnHeaderMenu` | 0..1 | prop `headerMenu` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | emit `modelContextChange`; ref API `attachModelContextChange()` / `detachModelContextChange()` |

## Methods

All 169 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ColumnPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
