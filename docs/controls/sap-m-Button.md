# `sap.m.Button` → `Ui5Button`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ButtonMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Button.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `text` | `string` | `''` | prop `text`, `v-model:text` |
| `type` | `sap.m.ButtonType` | `'Default'` | prop `type`, `v-model:type` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon`, `v-model:icon` |
| `iconFirst` | `boolean` | `true` | prop `iconFirst`, `v-model:iconFirst` |
| `activeIcon` | `sap.ui.core.URI` | `''` | prop `activeIcon`, `v-model:activeIcon` |
| `iconDensityAware` | `boolean` | `true` | prop `iconDensityAware`, `v-model:iconDensityAware` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection`, `v-model:textDirection` |
| `ariaHasPopup` | `sap.ui.core.aria.HasPopup` | `'None'` | prop `ariaHasPopup`, `v-model:ariaHasPopup` |
| `accessibleRole` | `sap.m.ButtonAccessibleRole` | `'Default'` | prop `accessibleRole`, `v-model:accessibleRole` |
| `badgeStyle` | `sap.m.BadgeStyle` | `'Default'` | prop `badgeStyle`, `v-model:badgeStyle` |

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
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `tap` | — | emit `tap`; ref API `attachTap()` / `detachTap()` |
| `press` | — | emit `press`; ref API `attachPress()` / `detachPress()` |

## Methods

All 182 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ButtonPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
