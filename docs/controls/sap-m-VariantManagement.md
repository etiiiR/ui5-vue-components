# `sap.m.VariantManagement` → `Ui5VariantManagement`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5VariantManagementMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5VariantManagement.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `supportDefault` | `boolean` | `true` | prop `supportDefault`, `v-model:supportDefault` |
| `supportFavorites` | `boolean` | `true` | prop `supportFavorites`, `v-model:supportFavorites` |
| `supportApplyAutomatically` | `boolean` | `true` | prop `supportApplyAutomatically`, `v-model:supportApplyAutomatically` |
| `supportPublic` | `boolean` | `true` | prop `supportPublic`, `v-model:supportPublic` |
| `supportContexts` | `boolean` | `false` | prop `supportContexts`, `v-model:supportContexts` |
| `selectedKey` | `string` | `''` | prop `selectedKey`, `v-model:selectedKey` |
| `defaultKey` | `string` | `''` | prop `defaultKey`, `v-model:defaultKey` |
| `showSaveAs` | `boolean` | `true` | prop `showSaveAs`, `v-model:showSaveAs` |
| `creationAllowed` | `boolean` | `true` | prop `creationAllowed`, `v-model:creationAllowed` |
| `showFooter` | `boolean` | `true` | prop `showFooter`, `v-model:showFooter` |
| `modified` | `boolean` | `false` | prop `modified`, `v-model:modified` |
| `popoverTitle` | `string` | `''` | prop `popoverTitle`, `v-model:popoverTitle` |
| `inErrorState` | `boolean` | `false` | prop `inErrorState`, `v-model:inErrorState` |
| `level` | `sap.ui.core.TitleLevel` | `'Auto'` | prop `level`, `v-model:level` |
| `titleStyle` | `sap.ui.core.TitleLevel` | `'Auto'` | prop `titleStyle`, `v-model:titleStyle` |
| `maxWidth` | `sap.ui.core.CSSSize` | `'100%'` | prop `maxWidth`, `v-model:maxWidth` |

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
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.m.VariantItem` | 0..n | prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |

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
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `save` | `name`, `overwrite`, `key`, `execute`, `def`, `public`, `contexts`, `tile` | emit `save`; ref API `attachSave()` / `detachSave()` |
| `cancel` | — | emit `cancel`; ref API `attachCancel()` / `detachCancel()` |
| `manageCancel` | — | emit `manageCancel`; ref API `attachManageCancel()` / `detachManageCancel()` |
| `manage` | `renamed`, `deleted`, `exe`, `fav`, `def`, `contexts` | emit `manage`; ref API `attachManage()` / `detachManage()` |
| `select` | `key` | emit `select`; ref API `attachSelect()` / `detachSelect()` |

## Methods

All 209 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5VariantManagementPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
