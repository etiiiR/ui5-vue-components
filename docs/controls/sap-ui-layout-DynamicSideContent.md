# `sap.ui.layout.DynamicSideContent` → `Ui5DynamicSideContent`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5DynamicSideContentMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5DynamicSideContent.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `showSideContent` | `boolean` | `true` | prop `showSideContent`, `v-model:showSideContent` |
| `showMainContent` | `boolean` | `true` | prop `showMainContent`, `v-model:showMainContent` |
| `sideContentVisibility` | `sap.ui.layout.SideContentVisibility` | `'ShowAboveS'` | prop `sideContentVisibility`, `v-model:sideContentVisibility` |
| `sideContentFallDown` | `sap.ui.layout.SideContentFallDown` | `'OnMinimumWidth'` | prop `sideContentFallDown`, `v-model:sideContentFallDown` |
| `sideContentWidthM` | `sap.ui.core.CSSSize` | `''` | prop `sideContentWidthM`, `v-model:sideContentWidthM` |
| `sideContentWidthL` | `sap.ui.core.CSSSize` | `''` | prop `sideContentWidthL`, `v-model:sideContentWidthL` |
| `sideContentWidthXL` | `sap.ui.core.CSSSize` | `''` | prop `sideContentWidthXL`, `v-model:sideContentWidthXL` |
| `equalSplit` | `boolean` | `false` | prop `equalSplit`, `v-model:equalSplit` |
| `containerQuery` | `boolean` | `false` | prop `containerQuery`, `v-model:containerQuery` |
| `sideContentPosition` | `sap.ui.layout.SideContentPosition` | `'End'` | prop `sideContentPosition`, `v-model:sideContentPosition` |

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
| `mainContent` | `sap.ui.core.Control` | 0..n | slot `mainContent`; ref API `getMainContent()`, `addMainContent()`, `insertMainContent()`, `removeMainContent()` |
| `sideContent` | `sap.ui.core.Control` | 0..n | slot `sideContent`; ref API `getSideContent()`, `addSideContent()`, `insertSideContent()`, `removeSideContent()` |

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
| `breakpointChanged` | `currentBreakpoint` | emit `breakpointChanged`; ref API `attachBreakpointChanged()` / `detachBreakpointChanged()` |

## Methods

All 186 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5DynamicSideContentPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
