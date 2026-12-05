# `sap.m.SplitApp` → `Ui5SplitApp`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5SplitAppMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5SplitApp.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.SplitContainer`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `homeIcon` | `any` | `null` | prop `homeIcon`, `v-model:homeIcon` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `defaultTransitionNameDetail` | `string` | `'slide'` | prop `defaultTransitionNameDetail` |
| `defaultTransitionNameMaster` | `string` | `'slide'` | prop `defaultTransitionNameMaster` |
| `mode` | `sap.m.SplitAppMode` | `'ShowHideMode'` | prop `mode` |
| `masterButtonText` | `string` | `''` | prop `masterButtonText` |
| `masterButtonTooltip` | `string` | `''` | prop `masterButtonTooltip` |
| `backgroundColor` | `string` | `''` | prop `backgroundColor` |
| `backgroundImage` | `sap.ui.core.URI` | `''` | prop `backgroundImage` |
| `backgroundRepeat` | `boolean` | `false` | prop `backgroundRepeat` |
| `backgroundOpacity` | `float` | `1` | prop `backgroundOpacity` |
| `width` | `sap.ui.core.CSSSize` | `'100%'` | prop `width` |
| `height` | `sap.ui.core.CSSSize` | `'100%'` | prop `height` |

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
| `detailPages` | `sap.ui.core.Control` | 0..n | prop `detailPages`; ref API `getDetailPages()`, `addDetailPage()`, `insertDetailPage()`, `removeDetailPage()` |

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
| `masterNavigate` (preventable) | — | ref API `attachMasterNavigate()` / `detachMasterNavigate()` |
| `afterMasterNavigate` | — | ref API `attachAfterMasterNavigate()` / `detachAfterMasterNavigate()` |
| `masterButton` | `show` | ref API `attachMasterButton()` / `detachMasterButton()` |
| `detailNavigate` (preventable) | — | ref API `attachDetailNavigate()` / `detachDetailNavigate()` |
| `afterDetailNavigate` | — | ref API `attachAfterDetailNavigate()` / `detachAfterDetailNavigate()` |
| `beforeMasterOpen` | — | ref API `attachBeforeMasterOpen()` / `detachBeforeMasterOpen()` |
| `afterMasterOpen` | — | ref API `attachAfterMasterOpen()` / `detachAfterMasterOpen()` |
| `beforeMasterClose` | — | ref API `attachBeforeMasterClose()` / `detachBeforeMasterClose()` |
| `afterMasterClose` | — | ref API `attachAfterMasterClose()` / `detachAfterMasterClose()` |
| `orientationChange` | `landscape` | emit `orientationChange`; ref API `attachOrientationChange()` / `detachOrientationChange()` |

## Methods

All 238 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5SplitAppPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
