# `sap.m.ViewSettingsDialog` → `Ui5ViewSettingsDialog`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ViewSettingsDialogMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ViewSettingsDialog.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `sortDescending` | `boolean` | `false` | prop `sortDescending`, `v-model:sortDescending` |
| `groupDescending` | `boolean` | `false` | prop `groupDescending`, `v-model:groupDescending` |
| `filterSearchOperator` | `sap.m.StringFilterOperator` | `'StartsWith'` | prop `filterSearchOperator` |
| `titleAlignment` | `sap.m.TitleAlignment` | `'Auto'` | prop `titleAlignment` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | ref API `getVisible()` / `setVisible()` |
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
| `sortItems` | `sap.m.ViewSettingsItem` | 0..n | prop `sortItems`; ref API `getSortItems()`, `addSortItem()`, `insertSortItem()`, `removeSortItem()` |
| `groupItems` | `sap.m.ViewSettingsItem` | 0..n | prop `groupItems`; ref API `getGroupItems()`, `addGroupItem()`, `insertGroupItem()`, `removeGroupItem()` |
| `filterItems` | `sap.m.ViewSettingsItem` | 0..n | prop `filterItems`; ref API `getFilterItems()`, `addFilterItem()`, `insertFilterItem()`, `removeFilterItem()` |
| `presetFilterItems` | `sap.m.ViewSettingsItem` | 0..n | prop `presetFilterItems`; ref API `getPresetFilterItems()`, `addPresetFilterItem()`, `insertPresetFilterItem()`, `removePresetFilterItem()` |
| `customTabs` | `sap.m.ViewSettingsCustomTab` | 0..n | prop `customTabs`; ref API `getCustomTabs()`, `addCustomTab()`, `insertCustomTab()`, `removeCustomTab()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `selectedSortItem` | `sap.m.ViewSettingsItem` | 0..1 | ref API `getSelectedSortItem()` |
| `selectedGroupItem` | `sap.m.ViewSettingsItem` | 0..1 | ref API `getSelectedGroupItem()` |
| `selectedPresetFilterItem` | `sap.m.ViewSettingsItem` | 0..1 | ref API `getSelectedPresetFilterItem()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `confirm` | `sortItem`, `sortDescending`, `groupItem`, `groupDescending`, `presetFilterItem`, `filterItems`, `filterKeys`, `filterCompoundKeys`, `filterString` | emit `confirm`; ref API `attachConfirm()` / `detachConfirm()` |
| `cancel` | — | emit `cancel`; ref API `attachCancel()` / `detachCancel()` |
| `resetFilters` | — | emit `resetFilters`; ref API `attachResetFilters()` / `detachResetFilters()` |
| `reset` | — | emit `reset`; ref API `attachReset()` / `detachReset()` |
| `filterDetailPageOpened` | `parentFilterItem` | emit `filterDetailPageOpened`; ref API `attachFilterDetailPageOpened()` / `detachFilterDetailPageOpened()` |
| `beforeClose` (preventable) | — | emit `beforeClose`; ref API `attachBeforeClose()` / `detachBeforeClose()` |

## Methods

All 227 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ViewSettingsDialogPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
