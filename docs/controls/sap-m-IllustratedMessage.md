# `sap.m.IllustratedMessage` → `Ui5IllustratedMessage`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5IllustratedMessageMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5IllustratedMessage.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `description` | `string` | `''` | prop `description`, `v-model:description` |
| `enableDefaultTitleAndDescription` | `boolean` | `true` | prop `enableDefaultTitleAndDescription`, `v-model:enableDefaultTitleAndDescription` |
| `enableFormattedText` | `boolean` | `false` | prop `enableFormattedText`, `v-model:enableFormattedText` |
| `enableVerticalResponsiveness` | `boolean` | `false` | prop `enableVerticalResponsiveness`, `v-model:enableVerticalResponsiveness` |
| `illustrationSize` | `sap.m.IllustratedMessageSize` | `'Auto'` | prop `illustrationSize`, `v-model:illustrationSize` |
| `illustrationType` | `string` | `'sapIllus-NoSearchResults'` | prop `illustrationType`, `v-model:illustrationType` |
| `src` | `sap.ui.core.URI` | `''` | prop `src`, `v-model:src` |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `ariaTitleLevel` | `sap.ui.core.TitleLevel` | `'Auto'` | prop `ariaTitleLevel`, `v-model:ariaTitleLevel` |
| `decorative` | `boolean` | `false` | prop `decorative`, `v-model:decorative` |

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
| `additionalContent` | `sap.ui.core.Control` | 0..n | slot `additionalContent`; prop `additionalContent`; ref API `getAdditionalContent()`, `addAdditionalContent()`, `insertAdditionalContent()`, `removeAdditionalContent()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
| `illustrationAriaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `illustrationAriaLabelledBy` (control IDs) |
| `illustrationAriaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `illustrationAriaDescribedBy` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |

## Methods

All 183 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5IllustratedMessagePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
