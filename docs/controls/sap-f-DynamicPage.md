# `sap.f.DynamicPage` → `Ui5DynamicPage`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5DynamicPageMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5DynamicPage.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `preserveHeaderStateOnScroll` | `boolean` | `false` | prop `preserveHeaderStateOnScroll`, `v-model:preserveHeaderStateOnScroll` |
| `headerExpanded` | `boolean` | `true` | prop `headerExpanded`, `v-model:headerExpanded` |
| `headerPinned` | `boolean` | `false` | prop `headerPinned`, `v-model:headerPinned` |
| `toggleHeaderOnTitleClick` | `boolean` | `true` | prop `toggleHeaderOnTitleClick`, `v-model:toggleHeaderOnTitleClick` |
| `showFooter` | `boolean` | `false` | prop `showFooter`, `v-model:showFooter` |
| `backgroundDesign` | `sap.m.PageBackgroundDesign` | `'Standard'` | prop `backgroundDesign`, `v-model:backgroundDesign` |
| `fitContent` | `boolean` | `false` | prop `fitContent`, `v-model:fitContent` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `title` | `sap.f.DynamicPageTitle` | 0..1 | ref API `getTitle()` / `setTitle()` |
| `header` | `sap.f.DynamicPageHeader` | 0..1 | ref API `getHeader()` / `setHeader()` |
| `content` | `sap.ui.core.Control` | 0..1 | ref API `getContent()` / `setContent()` |
| `footer` | `sap.m.IBar` | 0..1 | ref API `getFooter()` / `setFooter()` |
| `landmarkInfo` | `sap.f.DynamicPageAccessibleLandmarkInfo` | 0..1 | slot `landmarkInfo`; prop `landmarkInfo`; ref API `getLandmarkInfo()` / `setLandmarkInfo()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `stickySubheaderProvider` | `sap.f.IDynamicPageStickyContent` | 0..1 | prop `stickySubheaderProvider` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `pinnedStateChange` | `pinned` | emit `pinnedStateChange`; ref API `attachPinnedStateChange()` / `detachPinnedStateChange()` |
| `breakpointChange` | `currentRange`, `currentWidth` | emit `breakpointChange`; ref API `attachBreakpointChange()` / `detachBreakpointChange()` |

## Methods

All 182 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5DynamicPagePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
