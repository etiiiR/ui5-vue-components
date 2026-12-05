# `sap.m.Select` → `Ui5Select`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5SelectMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Select.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `name` | `string` | `''` | prop `name`, `v-model:name` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `editable` | `boolean` | `true` | prop `editable`, `v-model:editable` |
| `width` | `sap.ui.core.CSSSize` | `'auto'` | prop `width`, `v-model:width` |
| `maxWidth` | `sap.ui.core.CSSSize` | `'100%'` | prop `maxWidth`, `v-model:maxWidth` |
| `selectedKey` | `string` | `''` | ref API `getSelectedKey()` / `setSelectedKey()` |
| `selectedItemId` | `string` | `''` | prop `selectedItemId`, `v-model:selectedItemId` |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon`, `v-model:icon` |
| `type` | `sap.m.SelectType` | `'Default'` | prop `type`, `v-model:type` |
| `autoAdjustWidth` | `boolean` | `false` | prop `autoAdjustWidth`, `v-model:autoAdjustWidth` |
| `textAlign` | `sap.ui.core.TextAlign` | `'Initial'` | prop `textAlign`, `v-model:textAlign` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection`, `v-model:textDirection` |
| `valueState` | `sap.ui.core.ValueState` | `'None'` | prop `valueState`, `v-model:valueState` |
| `valueStateText` | `string` | `''` | prop `valueStateText`, `v-model:valueStateText` |
| `showSecondaryValues` | `boolean` | `false` | prop `showSecondaryValues`, `v-model:showSecondaryValues` |
| `resetOnMissingKey` | `boolean` | `false` | prop `resetOnMissingKey`, `v-model:resetOnMissingKey` |
| `forceSelection` | `boolean` | `true` | prop `forceSelection`, `v-model:forceSelection` |
| `wrapItemsText` | `boolean` | `false` | prop `wrapItemsText`, `v-model:wrapItemsText` |
| `columnRatio` | `sap.m.SelectColumnRatio` | `'3:2'` | prop `columnRatio`, `v-model:columnRatio` |
| `required` | `boolean` | `false` | prop `required`, `v-model:required` |
| `twoColumnSeparator` | `sap.m.SelectTwoColumnSeparator` | `'Dash'` | prop `twoColumnSeparator`, `v-model:twoColumnSeparator` |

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
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.ui.core.Item` | 0..n | prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `selectedItem` | `sap.ui.core.Item` | 0..1 | ref API `getSelectedItem()` |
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
| `change` | `selectedItem`, `previousSelectedItem` | emit `change`; ref API `attachChange()` / `detachChange()` |
| `liveChange` | `selectedItem` | emit `liveChange`; ref API `attachLiveChange()` / `detachLiveChange()` |
| `beforeOpen` | — | emit `beforeOpen`; ref API `attachBeforeOpen()` / `detachBeforeOpen()` |

## Methods

All 240 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5SelectPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
