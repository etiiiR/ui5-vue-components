# `sap.m.HeaderContainer` → `Ui5HeaderContainer`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5HeaderContainerMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5HeaderContainer.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `scrollStep` | `int` | `300` | prop `scrollStep`, `v-model:scrollStep` |
| `scrollStepByItem` | `int` | `1` | prop `scrollStepByItem`, `v-model:scrollStepByItem` |
| `scrollTime` | `int` | `500` | prop `scrollTime`, `v-model:scrollTime` |
| `showOverflowItem` | `boolean` | `true` | prop `showOverflowItem`, `v-model:showOverflowItem` |
| `showDividers` | `boolean` | `true` | prop `showDividers`, `v-model:showDividers` |
| `orientation` | `sap.ui.core.Orientation` | `'Horizontal'` | prop `orientation`, `v-model:orientation` |
| `backgroundDesign` | `sap.m.BackgroundDesign` | `'Transparent'` | prop `backgroundDesign`, `v-model:backgroundDesign` |
| `width` | `sap.ui.core.CSSSize` | — | prop `width`, `v-model:width` |
| `height` | `sap.ui.core.CSSSize` | — | prop `height`, `v-model:height` |
| `gridLayout` | `boolean` | `false` | prop `gridLayout`, `v-model:gridLayout` |
| `snapToRow` | `boolean` | `false` | prop `snapToRow`, `v-model:snapToRow` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked`, `v-model:blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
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
| `content` | `sap.ui.core.Control` | 0..n | prop `content`; ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.ID` | 0..n | prop `ariaLabelledBy` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `scroll` | — | emit `scroll`; ref API `attachScroll()` / `detachScroll()` |

## Methods

All 180 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5HeaderContainerPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
