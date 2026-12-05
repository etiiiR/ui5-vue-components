# `sap.m.IconTabHeader` → `Ui5IconTabHeader`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5IconTabHeaderMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5IconTabHeader.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `showSelection` (deprecated) | `boolean` | `true` | prop `showSelection` |
| `selectedKey` | `string` | `''` | prop `selectedKey`, `v-model:selectedKey` |
| `visible` | `boolean` | `true` | prop `visible` |
| `enabled` | `boolean` | `true` | prop `enabled` |
| `mode` | `sap.m.IconTabHeaderMode` | `'Standard'` | prop `mode` |
| `showOverflowSelectList` (deprecated) | `boolean` | `false` | prop `showOverflowSelectList` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Solid'` | prop `backgroundDesign` |
| `enableTabReordering` | `boolean` | `false` | prop `enableTabReordering` |
| `maxNestingLevel` | `int` | `0` | prop `maxNestingLevel` |
| `tabDensityMode` | `sap.m.IconTabDensityMode` | `'Cozy'` | prop `tabDensityMode` |
| `ariaTexts` | `object` | `null` | prop `ariaTexts` |
| `tabsOverflowMode` | `sap.m.TabsOverflowMode` | `'End'` | prop `tabsOverflowMode` |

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
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.m.IconTab` | 0..n | default slot; prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |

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
| `select` | `item`, `key`, `previousKey` | emit `select`; ref API `attachSelect()` / `detachSelect()` |

## Methods

All 176 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5IconTabHeaderPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
