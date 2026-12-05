# `sap.m.Carousel` → `Ui5Carousel`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5CarouselMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Carousel.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `height` | `sap.ui.core.CSSSize` | `'100%'` | prop `height`, `v-model:height` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width`, `v-model:width` |
| `loop` | `boolean` | `false` | prop `loop`, `v-model:loop` |
| `showPageIndicator` | `boolean` | `true` | prop `showPageIndicator`, `v-model:showPageIndicator` |
| `pageIndicatorPlacement` | `sap.m.CarouselPageIndicatorPlacementType` | `'Bottom'` | prop `pageIndicatorPlacement`, `v-model:pageIndicatorPlacement` |
| `showBusyIndicator` (deprecated since 1.18.7) | `boolean` | `true` | prop `showBusyIndicator`, `v-model:showBusyIndicator` |
| `arrowsPlacement` | `sap.m.CarouselArrowsPlacement` | `'Content'` | prop `arrowsPlacement`, `v-model:arrowsPlacement` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Translucent'` | prop `backgroundDesign`, `v-model:backgroundDesign` |
| `pageIndicatorBackgroundDesign` | `sap.m.BackgroundDesign` | `'Solid'` | prop `pageIndicatorBackgroundDesign`, `v-model:pageIndicatorBackgroundDesign` |
| `pageIndicatorBorderDesign` | `sap.m.BorderDesign` | `'Solid'` | prop `pageIndicatorBorderDesign`, `v-model:pageIndicatorBorderDesign` |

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
| `pages` | `sap.ui.core.Control` | 0..n | prop `pages`; ref API `getPages()`, `addPage()`, `insertPage()`, `removePage()` |
| `customLayout` | `sap.m.CarouselLayout` | 0..1 | prop `customLayout`; ref API `getCustomLayout()` / `setCustomLayout()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `activePage` | `sap.ui.core.Control` | 0..1 | prop `activePage` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `loadPage` | `pageId` | ref API `attachLoadPage()` / `detachLoadPage()` |
| `unloadPage` | `pageId` | ref API `attachUnloadPage()` / `detachUnloadPage()` |
| `pageChanged` | `oldActivePageId`, `newActivePageId`, `activePages` | emit `pageChanged`; ref API `attachPageChanged()` / `detachPageChanged()` |
| `beforePageChanged` | `activePages` | emit `beforePageChanged`; ref API `attachBeforePageChanged()` / `detachBeforePageChanged()` |

## Methods

All 194 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5CarouselPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
