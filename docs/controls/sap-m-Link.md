# `sap.m.Link` → `Ui5Link`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5LinkMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Link.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `text` | `string` | `''` | prop `text`, `v-model:text` |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon`, `v-model:icon` |
| `endIcon` | `sap.ui.core.URI` | `''` | prop `endIcon`, `v-model:endIcon` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `target` | `string` | `''` | prop `target`, `v-model:target` |
| `rel` | `string` | `''` | prop `rel`, `v-model:rel` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `href` | `sap.ui.core.URI` | `''` | prop `href`, `v-model:href` |
| `validateUrl` | `boolean` | `false` | prop `validateUrl`, `v-model:validateUrl` |
| `wrapping` | `boolean` | `false` | prop `wrapping`, `v-model:wrapping` |
| `textAlign` | `sap.ui.core.TextAlign` | `'Initial'` | prop `textAlign`, `v-model:textAlign` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection`, `v-model:textDirection` |
| `subtle` | `boolean` | `false` | prop `subtle`, `v-model:subtle` |
| `emphasized` | `boolean` | `false` | prop `emphasized`, `v-model:emphasized` |
| `ariaHasPopup` | `sap.ui.core.aria.HasPopup` | `'None'` | prop `ariaHasPopup`, `v-model:ariaHasPopup` |
| `accessibleRole` | `sap.m.LinkAccessibleRole` | `'Default'` | prop `accessibleRole`, `v-model:accessibleRole` |
| `reactiveAreaMode` | `sap.m.ReactiveAreaMode` | `'Inline'` | prop `reactiveAreaMode`, `v-model:reactiveAreaMode` |
| `emptyIndicatorMode` | `sap.m.EmptyIndicatorMode` | `'Off'` | prop `emptyIndicatorMode`, `v-model:emptyIndicatorMode` |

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

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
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
| `press` | `ctrlKey`, `metaKey` | emit `press`; ref API `attachPress()` / `detachPress()` |

## Methods

All 197 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5LinkPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
