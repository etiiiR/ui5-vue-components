# `sap.m.SplitContainer` → `Ui5SplitContainer`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5SplitContainerMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5SplitContainer.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `defaultTransitionNameDetail` | `string` | `'slide'` | prop `defaultTransitionNameDetail`, `v-model:defaultTransitionNameDetail` |
| `defaultTransitionNameMaster` | `string` | `'slide'` | prop `defaultTransitionNameMaster`, `v-model:defaultTransitionNameMaster` |
| `mode` | `sap.m.SplitAppMode` | `'ShowHideMode'` | prop `mode`, `v-model:mode` |
| `masterButtonText` | `string` | `''` | prop `masterButtonText`, `v-model:masterButtonText` |
| `masterButtonTooltip` | `string` | `''` | prop `masterButtonTooltip`, `v-model:masterButtonTooltip` |
| `backgroundColor` | `string` | `''` | prop `backgroundColor`, `v-model:backgroundColor` |
| `backgroundImage` | `sap.ui.core.URI` | `''` | prop `backgroundImage`, `v-model:backgroundImage` |
| `backgroundRepeat` | `boolean` | `false` | prop `backgroundRepeat`, `v-model:backgroundRepeat` |
| `backgroundOpacity` | `float` | `1` | prop `backgroundOpacity`, `v-model:backgroundOpacity` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width`, `v-model:width` |
| `height` | `sap.ui.core.CSSSize` | `'100%'` | prop `height`, `v-model:height` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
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
| `masterPages` | `sap.ui.core.Control` | 0..n | prop `masterPages`; ref API `getMasterPages()`, `addMasterPage()`, `insertMasterPage()`, `removeMasterPage()` |
| `detailPages` | `sap.ui.core.Control` | 0..n | default slot; prop `detailPages`; ref API `getDetailPages()`, `addDetailPage()`, `insertDetailPage()`, `removeDetailPage()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `initialMaster` | `sap.ui.core.Control` | 0..1 | prop `initialMaster` (control IDs) |
| `initialDetail` | `sap.ui.core.Control` | 0..1 | prop `initialDetail` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `masterNavigate` (preventable) | — | emit `masterNavigate`; ref API `attachMasterNavigate()` / `detachMasterNavigate()` |
| `afterMasterNavigate` | — | emit `afterMasterNavigate`; ref API `attachAfterMasterNavigate()` / `detachAfterMasterNavigate()` |
| `masterButton` | `show` | emit `masterButton`; ref API `attachMasterButton()` / `detachMasterButton()` |
| `detailNavigate` (preventable) | — | emit `detailNavigate`; ref API `attachDetailNavigate()` / `detachDetailNavigate()` |
| `afterDetailNavigate` | — | emit `afterDetailNavigate`; ref API `attachAfterDetailNavigate()` / `detachAfterDetailNavigate()` |
| `beforeMasterOpen` | — | emit `beforeMasterOpen`; ref API `attachBeforeMasterOpen()` / `detachBeforeMasterOpen()` |
| `afterMasterOpen` | — | emit `afterMasterOpen`; ref API `attachAfterMasterOpen()` / `detachAfterMasterOpen()` |
| `beforeMasterClose` | — | emit `beforeMasterClose`; ref API `attachBeforeMasterClose()` / `detachBeforeMasterClose()` |
| `afterMasterClose` | — | emit `afterMasterClose`; ref API `attachAfterMasterClose()` / `detachAfterMasterClose()` |

## Methods

All 233 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5SplitContainerPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
