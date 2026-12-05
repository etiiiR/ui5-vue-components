# `sap.m.IconTabBar` → `Ui5IconTabBar`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5IconTabBarMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5IconTabBar.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `showSelection` (deprecated since 1.15) | `boolean` | `true` | prop `showSelection` |
| `expandable` | `boolean` | `true` | prop `expandable` |
| `expanded` | `boolean` | `true` | prop `expanded`, `v-model:expanded` |
| `selectedKey` | `string` | `''` | prop `selectedKey`, `v-model:selectedKey` |
| `upperCase` | `boolean` | `false` | prop `upperCase` |
| `stretchContentHeight` | `boolean` | `false` | prop `stretchContentHeight` |
| `applyContentPadding` | `boolean` | `true` | prop `applyContentPadding` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Solid'` | prop `backgroundDesign` |
| `headerMode` | `sap.m.IconTabHeaderMode` | `'Standard'` | prop `headerMode` |
| `showOverflowSelectList` (deprecated since 1.77) | `boolean` | `false` | prop `showOverflowSelectList` |
| `headerBackgroundDesign` | `sap.m.BackgroundDesign` | `'Solid'` | prop `headerBackgroundDesign` |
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
| `visible` | `boolean` | `true` | prop `visible` |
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
| `content` | `sap.ui.core.Control` | 0..n | slot `content`; ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |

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
| `select` | `item`, `key`, `previousKey`, `selectedItem`, `selectedKey` | emit `select`; ref API `attachSelect()` / `detachSelect()` |
| `expand` | `expand`, `collapse` | emit `expand`; ref API `attachExpand()` / `detachExpand()` |

## Methods

All 197 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5IconTabBarPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
- SAPUI5 1.153 keeps `setSelectedItem` private. Use `setSelectedKey` for programmatic selection.
