# `sap.m.ActionTileContent` → `Ui5ActionTileContent`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ActionTileContentMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ActionTileContent.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.TileContent`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `footer` | `string` | `''` | ref API `getFooter()` / `setFooter()` |
| `footerColor` | `sap.m.ValueColor` | `'Neutral'` | ref API `getFooterColor()` / `setFooterColor()` |
| `size` (deprecated since 1.38.0) | `sap.m.Size` | `'Auto'` | ref API `getSize()` / `setSize()` |
| `unit` | `string` | `''` | ref API `getUnit()` / `setUnit()` |
| `disabled` | `boolean` | `false` | ref API `getDisabled()` / `setDisabled()` |
| `frameType` | `sap.m.FrameType` | `'Auto'` | ref API `getFrameType()` / `setFrameType()` |
| `priority` | `sap.m.Priority` | `'None'` | prop `priority`, `v-model:priority` |
| `priorityText` | `string` | `''` | prop `priorityText`, `v-model:priorityText` |
| `additionalPriority` | `sap.m.Priority` | `'None'` | ref API `getAdditionalPriority()` / `setAdditionalPriority()` |
| `additionalPriorityText` | `string` | `''` | ref API `getAdditionalPriorityText()` / `setAdditionalPriorityText()` |
| `state` | `sap.m.LoadState` | `'Loaded'` | ref API `getState()` / `setState()` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `content` | `sap.ui.core.Control` | 0..1 | ref API `getContent()` / `setContent()` |
| `headerLink` | `sap.m.Link` | 0..1 | slot `headerLink`; prop `headerLink`; ref API `getHeaderLink()` / `setHeaderLink()` |
| `attributes` | `sap.m.TileAttribute` | 0..n | default slot; prop `attributes`; ref API `getAttributes()`, `addAttribute()`, `insertAttribute()`, `removeAttribute()` |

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
| `linkPress` | `ctrlKey`, `metaKey`, `attribute`, `link` | emit `linkPress`; ref API `attachLinkPress()` / `detachLinkPress()` |

## Methods

All 185 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ActionTileContentPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
- SAPUI5 1.153 treats the inherited TileContent rendering setters as protected. Its ActionTileContent renderer always renders attributes and has no footer.
