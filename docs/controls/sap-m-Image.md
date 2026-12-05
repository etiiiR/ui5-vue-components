# `sap.m.Image` → `Ui5Image`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ImageMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Image.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `src` | `sap.ui.core.URI` | `''` | prop `src`, `v-model:src` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `height` | `sap.ui.core.CSSSize` | `''` | prop `height`, `v-model:height` |
| `decorative` | `boolean` | `true` | prop `decorative`, `v-model:decorative` |
| `alt` | `string` | `''` | prop `alt`, `v-model:alt` |
| `useMap` | `string` | `''` | prop `useMap` |
| `densityAware` | `boolean` | `false` | prop `densityAware` |
| `activeSrc` | `sap.ui.core.URI` | `''` | prop `activeSrc`, `v-model:activeSrc` |
| `mode` | `sap.m.ImageMode` | `'Image'` | prop `mode`, `v-model:mode` |
| `backgroundSize` | `string` | `'cover'` | prop `backgroundSize` |
| `backgroundPosition` | `string` | `'initial'` | prop `backgroundPosition` |
| `backgroundRepeat` | `string` | `'no-repeat'` | prop `backgroundRepeat` |
| `lazyLoading` | `boolean` | `false` | prop `lazyLoading` |
| `ariaHasPopup` | `sap.ui.core.aria.HasPopup` | `'None'` | prop `ariaHasPopup` |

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
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | prop `dependents`; ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `detailBox` | `sap.m.LightBox` | 0..1 | prop `detailBox`; ref API `getDetailBox()` / `setDetailBox()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `ariaDetails` | `sap.ui.core.Control` | 0..n | prop `ariaDetails` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `validationSuccess`; ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `validationError`; ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | emit `parseError`; ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | emit `formatError`; ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | emit `modelContextChange`; ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `tap` | — | emit `tap`; ref API `attachTap()` / `detachTap()` |
| `press` | — | emit `press`; ref API `attachPress()` / `detachPress()` |
| `load` | — | emit `load`; ref API `attachLoad()` / `detachLoad()` |
| `error` | — | emit `error`; ref API `attachError()` / `detachError()` |

## Methods

All 202 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ImagePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
