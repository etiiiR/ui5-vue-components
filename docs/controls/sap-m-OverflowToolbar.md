# `sap.m.OverflowToolbar` → `Ui5OverflowToolbar`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5OverflowToolbarMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5OverflowToolbar.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.Toolbar`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `asyncMode` | `boolean` | `false` | prop `asyncMode`, `v-model:asyncMode` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked`, `v-model:blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds`, `v-model:fieldGroupIds` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `active` | `boolean` | `false` | prop `active`, `v-model:active` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `height` | `sap.ui.core.CSSSize` | `''` | prop `height`, `v-model:height` |
| `design` | `sap.m.ToolbarDesign` | `'Auto'` | prop `design`, `v-model:design` |
| `style` | `sap.m.ToolbarStyle` | `'Standard'` | prop `style`, `v-model:style` |
| `ariaHasPopup` | `string` | `''` | prop `ariaHasPopup`, `v-model:ariaHasPopup` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | prop `dependents`; ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `content` | `sap.ui.core.Control` | 0..n | default slot; ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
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
| `press` | `srcControl` | emit `press`; ref API `attachPress()` / `detachPress()` |

## Methods

All 181 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5OverflowToolbarPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
