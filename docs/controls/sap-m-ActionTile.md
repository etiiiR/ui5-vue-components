# `sap.m.ActionTile` → `Ui5ActionTile`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ActionTileMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ActionTile.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.GenericTile`. Rendering is native Vue; no SAPUI5 runtime is required.

The constructor uses `mode=ActionMode` and `frameType=TwoByOne`, as in UI5 init. Vue event and v-model listeners pass through to the inherited control.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `enableDynamicHeight` | `boolean` | `false` | prop `enableDynamicHeight`, `v-model:enableDynamicHeight` |
| `enableIconFrame` | `boolean` | `false` | prop `enableIconFrame`, `v-model:enableIconFrame` |
| `priority` | `sap.m.Priority` | `'None'` | prop `priority`, `v-model:priority` |
| `priorityText` | `string` | `''` | prop `priorityText`, `v-model:priorityText` |
| `badgeIcon` | `sap.ui.core.URI` | `''` | prop `badgeIcon`, `v-model:badgeIcon` |
| `badgeValueState` | `sap.ui.core.ValueState` | `'None'` | prop `badgeValueState`, `v-model:badgeValueState` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked`, `v-model:blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds`, `v-model:fieldGroupIds` |
| `mode` | `sap.m.GenericTileMode` | `'ContentMode'` | prop `mode`, `v-model:mode` |
| `header` | `string` | `''` | prop `header`, `v-model:header` |
| `subheader` | `string` | `''` | prop `subheader`, `v-model:subheader` |
| `failedText` | `string` | `''` | prop `failedText`, `v-model:failedText` |
| `size` (deprecated since 1.38.0) | `sap.m.Size` | `'Auto'` | prop `size`, `v-model:size` |
| `frameType` | `sap.m.FrameType` | `'OneByOne'` | prop `frameType`, `v-model:frameType` |
| `systemInfo` | `string` | `''` | prop `systemInfo`, `v-model:systemInfo` |
| `appShortcut` | `string` | `''` | prop `appShortcut`, `v-model:appShortcut` |
| `backgroundImage` | `sap.ui.core.URI` | `''` | prop `backgroundImage`, `v-model:backgroundImage` |
| `headerImage` | `sap.ui.core.URI` | `''` | prop `headerImage`, `v-model:headerImage` |
| `state` | `sap.m.LoadState` | `'Loaded'` | prop `state`, `v-model:state` |
| `imageDescription` | `string` | `''` | prop `imageDescription`, `v-model:imageDescription` |
| `scope` | `sap.m.GenericTileScope` | `'Display'` | prop `scope`, `v-model:scope` |
| `sizeBehavior` | `sap.m.TileSizeBehavior` | `'Responsive'` | prop `sizeBehavior`, `v-model:sizeBehavior` |
| `ariaLabel` | `string` | `''` | prop `ariaLabel`, `v-model:ariaLabel` |
| `ariaRole` | `string` | `''` | prop `ariaRole`, `v-model:ariaRole` |
| `ariaRoleDescription` | `string` | `''` | prop `ariaRoleDescription`, `v-model:ariaRoleDescription` |
| `url` | `sap.ui.core.URI` | `''` | prop `url`, `v-model:url` |
| `enableNavigationButton` | `boolean` | `false` | prop `enableNavigationButton`, `v-model:enableNavigationButton` |
| `pressEnabled` | `boolean` | `true` | prop `pressEnabled`, `v-model:pressEnabled` |
| `navigationButtonText` | `string` | `''` | prop `navigationButtonText`, `v-model:navigationButtonText` |
| `wrappingType` | `sap.m.WrappingType` | `'Normal'` | prop `wrappingType`, `v-model:wrappingType` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `additionalTooltip` | `string` | `''` | prop `additionalTooltip`, `v-model:additionalTooltip` |
| `tileIcon` | `sap.ui.core.URI` | `''` | prop `tileIcon`, `v-model:tileIcon` |
| `backgroundColor` | `string` | `'#5b738b'` | prop `backgroundColor`, `v-model:backgroundColor` |
| `valueColor` | `sap.m.ValueColor` | `'None'` | prop `valueColor`, `v-model:valueColor` |
| `iconLoaded` | `boolean` | `true` | prop `iconLoaded`, `v-model:iconLoaded` |
| `renderOnThemeChange` | `boolean` | `false` | prop `renderOnThemeChange`, `v-model:renderOnThemeChange` |
| `tileBadge` | `string` | `''` | prop `tileBadge`, `v-model:tileBadge` |
| `dropAreaOffset` | `int` | `0` | prop `dropAreaOffset`, `v-model:dropAreaOffset` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | prop `dependents`; ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `tileContent` | `sap.m.TileContent` | 0..n | prop `tileContent`; ref API `getTileContent()`, `addTileContent()`, `insertTileContent()`, `removeTileContent()` |
| `linkTileContents` | `sap.m.LinkTileContent` | 0..n | prop `linkTileContents`; ref API `getLinkTileContents()`, `addLinkTileContent()`, `insertLinkTileContent()`, `removeLinkTileContent()` |
| `icon` | `sap.ui.core.Control` | 0..1 | prop `icon`; ref API `getIcon()` / `setIcon()` |
| `actionButtons` | `sap.m.Button` | 0..n | prop `actionButtons`; ref API `getActionButtons()`, `addActionButton()`, `insertActionButton()`, `removeActionButton()` |
| `badge` | `sap.m.TileInfo` | 0..1 | prop `badge`; ref API `getBadge()` / `setBadge()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `press` | `scope`, `action`, `domRef` | emit `press`; ref API `attachPress()` / `detachPress()` |

## Methods

All 197 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ActionTilePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
