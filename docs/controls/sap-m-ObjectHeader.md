# `sap.m.ObjectHeader` → `Ui5ObjectHeader`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ObjectHeaderMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ObjectHeader.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `number` | `string` | `''` | prop `number`, `v-model:number` |
| `numberUnit` | `string` | `''` | prop `numberUnit`, `v-model:numberUnit` |
| `intro` | `string` | `''` | prop `intro`, `v-model:intro` |
| `introActive` | `boolean` | `false` | prop `introActive` |
| `titleActive` | `boolean` | `false` | prop `titleActive` |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon` |
| `iconActive` | `boolean` | `false` | prop `iconActive` |
| `iconAlt` | `string` | `''` | prop `iconAlt` |
| `iconTooltip` | `string` | `''` | prop `iconTooltip` |
| `iconDensityAware` | `boolean` | `true` | prop `iconDensityAware` |
| `imageShape` | `sap.m.ObjectHeaderPictureShape` | `'Square'` | prop `imageShape` |
| `markFavorite` (deprecated) | `boolean` | `false` | prop `markFavorite` |
| `markFlagged` (deprecated) | `boolean` | `false` | prop `markFlagged` |
| `showMarkers` (deprecated) | `boolean` | `false` | prop `showMarkers` |
| `showTitleSelector` | `boolean` | `false` | prop `showTitleSelector` |
| `numberState` | `sap.ui.core.ValueState` | `'None'` | prop `numberState` |
| `condensed` | `boolean` | `false` | prop `condensed` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `null` | prop `backgroundDesign` |
| `responsive` | `boolean` | `false` | prop `responsive` |
| `fullScreenOptimized` | `boolean` | `false` | prop `fullScreenOptimized` |
| `titleHref` | `sap.ui.core.URI` | `''` | prop `titleHref` |
| `titleTarget` | `string` | `''` | prop `titleTarget` |
| `introHref` | `sap.ui.core.URI` | `''` | prop `introHref` |
| `introTarget` | `string` | `''` | prop `introTarget` |
| `titleTextDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `titleTextDirection` |
| `introTextDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `introTextDirection` |
| `numberTextDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `numberTextDirection` |
| `titleSelectorTooltip` | `string` | `'Options'` | prop `titleSelectorTooltip` |
| `titleLevel` | `sap.ui.core.TitleLevel` | `'H1'` | prop `titleLevel` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked`, `v-model:blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds`, `v-model:fieldGroupIds` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | prop `dependents`; ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `attributes` | `sap.m.ObjectAttribute` | 0..n | default slot; prop `attributes`; ref API `getAttributes()`, `addAttribute()`, `insertAttribute()`, `removeAttribute()` |
| `firstStatus` | `sap.m.ObjectStatus` | 0..1 | ref API `getFirstStatus()` / `setFirstStatus()` |
| `secondStatus` | `sap.m.ObjectStatus` | 0..1 | ref API `getSecondStatus()` / `setSecondStatus()` |
| `statuses` | `sap.ui.core.Control` | 0..n | prop `statuses`; ref API `getStatuses()`, `addStatus()`, `insertStatus()`, `removeStatus()` |
| `additionalNumbers` | `sap.m.ObjectNumber` | 0..n | prop `additionalNumbers`; ref API `getAdditionalNumbers()`, `addAdditionalNumber()`, `insertAdditionalNumber()`, `removeAdditionalNumber()` |
| `headerContainer` | `sap.m.ObjectHeaderContainer` | 0..1 | slot `headerContainer`; prop `headerContainer`; ref API `getHeaderContainer()` / `setHeaderContainer()` |
| `markers` | `sap.m.ObjectMarker` | 0..n | prop `markers`; ref API `getMarkers()`, `addMarker()`, `insertMarker()`, `removeMarker()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `validationSuccess`; ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `validationError`; ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `parseError`; ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `formatError`; ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | emit `modelContextChange`; ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `titlePress` | `domRef` | emit `titlePress`; ref API `attachTitlePress()` / `detachTitlePress()` |
| `introPress` | `domRef` | emit `introPress`; ref API `attachIntroPress()` / `detachIntroPress()` |
| `iconPress` | `domRef` | emit `iconPress`; ref API `attachIconPress()` / `detachIconPress()` |
| `titleSelectorPress` | `domRef` | emit `titleSelectorPress`; ref API `attachTitleSelectorPress()` / `detachTitleSelectorPress()` |

## Methods

All 261 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ObjectHeaderPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
