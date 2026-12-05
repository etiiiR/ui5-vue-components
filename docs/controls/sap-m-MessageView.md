# `sap.m.MessageView` → `Ui5MessageView`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5MessageViewMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5MessageView.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `asyncDescriptionHandler` | `function` | `null` | prop `asyncDescriptionHandler`, `v-model:asyncDescriptionHandler` |
| `asyncURLHandler` | `function` | `null` | prop `asyncURLHandler`, `v-model:asyncURLHandler` |
| `groupItems` | `boolean` | `false` | prop `groupItems`, `v-model:groupItems` |
| `showDetailsPageHeader` | `boolean` | `true` | prop `showDetailsPageHeader`, `v-model:showDetailsPageHeader` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds`, `v-model:fieldGroupIds` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `items` | `sap.m.MessageItem` | 0..n | prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |
| `headerButton` | `sap.m.Button` | 0..1 | slot `headerButton`; ref API `getHeaderButton()` / `setHeaderButton()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `validationSuccess`; ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `validationError`; ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `parseError`; ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `formatError`; ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | emit `modelContextChange`; ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `afterOpen` | `openBy` | emit `afterOpen`; ref API `attachAfterOpen()` / `detachAfterOpen()` |
| `itemSelect` | `item`, `messageTypeFilter` | emit `itemSelect`; ref API `attachItemSelect()` / `detachItemSelect()` |
| `listSelect` | `messageTypeFilter` | emit `listSelect`; ref API `attachListSelect()` / `detachListSelect()` |
| `longtextLoaded` | — | emit `longtextLoaded`; ref API `attachLongtextLoaded()` / `detachLongtextLoaded()` |
| `urlValidated` | — | emit `urlValidated`; ref API `attachUrlValidated()` / `detachUrlValidated()` |
| `activeTitlePress` | `item` | emit `activeTitlePress`; ref API `attachActiveTitlePress()` / `detachActiveTitlePress()` |
| `onClose` | — | emit `onClose`; ref API `attachOnClose()` / `detachOnClose()` |

The built-in long-text callback is used when `asyncDescriptionHandler` is omitted; set it to `null` to disable loading. Use a Vue VNode or the `headerButton` slot for the header action, and a Link VNode for a MessageItem link.

## Methods

All 126 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5MessageViewPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
