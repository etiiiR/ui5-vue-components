# `sap.m.MessagePopover` → `Ui5MessagePopover`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5MessagePopoverMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5MessagePopover.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `asyncDescriptionHandler` | `function` | `null` | prop `asyncDescriptionHandler` |
| `asyncURLHandler` | `function` | `null` | prop `asyncURLHandler` |
| `placement` | `sap.m.VerticalPlacementType` | `'Vertical'` | prop `placement` |
| `initiallyExpanded` | `boolean` | `true` | prop `initiallyExpanded` |
| `groupItems` | `boolean` | `false` | prop `groupItems` |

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
| `items` | `sap.m.MessageItem` | 0..n | prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |
| `headerButton` | `sap.m.Button` | 0..1 | slot `headerButton`; ref API `getHeaderButton()` / `setHeaderButton()` |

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
| `afterOpen` | `openBy` | emit `afterOpen`; ref API `attachAfterOpen()` / `detachAfterOpen()` |
| `afterClose` | `openBy` | emit `afterClose`; ref API `attachAfterClose()` / `detachAfterClose()` |
| `beforeOpen` | `openBy` | emit `beforeOpen`; ref API `attachBeforeOpen()` / `detachBeforeOpen()` |
| `beforeClose` | `openBy` | emit `beforeClose`; ref API `attachBeforeClose()` / `detachBeforeClose()` |
| `itemSelect` | `item`, `messageTypeFilter` | emit `itemSelect`; ref API `attachItemSelect()` / `detachItemSelect()` |
| `listSelect` | `messageTypeFilter` | emit `listSelect`; ref API `attachListSelect()` / `detachListSelect()` |
| `longtextLoaded` | — | emit `longtextLoaded`; ref API `attachLongtextLoaded()` / `detachLongtextLoaded()` |
| `urlValidated` | — | emit `urlValidated`; ref API `attachUrlValidated()` / `detachUrlValidated()` |
| `activeTitlePress` | `item` | emit `activeTitlePress`; ref API `attachActiveTitlePress()` / `detachActiveTitlePress()` |

## Methods

All 199 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5MessagePopoverPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
