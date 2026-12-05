# `sap.m.Page` → `Ui5Page`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5PageMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Page.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `titleLevel` | `sap.ui.core.TitleLevel` | `'Auto'` | prop `titleLevel`, `v-model:titleLevel` |
| `titleAlignment` | `sap.m.TitleAlignment` | `'Auto'` | prop `titleAlignment`, `v-model:titleAlignment` |
| `showNavButton` | `boolean` | `false` | prop `showNavButton`, `v-model:showNavButton` |
| `navButtonType` (deprecated since 1.20) | `sap.m.ButtonType` | `'Back'` | prop `navButtonType`, `v-model:navButtonType` |
| `showHeader` | `boolean` | `true` | prop `showHeader`, `v-model:showHeader` |
| `showSubHeader` | `boolean` | `true` | prop `showSubHeader`, `v-model:showSubHeader` |
| `navButtonText` (deprecated since 1.20) | `string` | `''` | prop `navButtonText`, `v-model:navButtonText` |
| `navButtonTooltip` | `string` | `''` | prop `navButtonTooltip`, `v-model:navButtonTooltip` |
| `enableScrolling` | `boolean` | `true` | prop `enableScrolling`, `v-model:enableScrolling` |
| `icon` (deprecated since 1.20) | `sap.ui.core.URI` | `''` | prop `icon`, `v-model:icon` |
| `backgroundDesign` | `sap.m.PageBackgroundDesign` | `'Standard'` | prop `backgroundDesign`, `v-model:backgroundDesign` |
| `showFooter` | `boolean` | `true` | prop `showFooter`, `v-model:showFooter` |
| `contentOnlyBusy` | `boolean` | `false` | prop `contentOnlyBusy`, `v-model:contentOnlyBusy` |
| `floatingFooter` | `boolean` | `false` | prop `floatingFooter`, `v-model:floatingFooter` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | ref API `getVisible()` / `setVisible()` |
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
| `content` | `sap.ui.core.Control` | 0..n | default slot; ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |
| `customHeader` | `sap.m.IBar` | 0..1 | ref API `getCustomHeader()` / `setCustomHeader()` |
| `footer` | `sap.m.IBar` | 0..1 | slot `footer`; ref API `getFooter()` / `setFooter()` |
| `subHeader` | `sap.m.IBar` | 0..1 | slot `subHeader`; ref API `getSubHeader()` / `setSubHeader()` |
| `headerContent` | `sap.ui.core.Control` | 0..n | slot `headerContent`; ref API `getHeaderContent()`, `addHeaderContent()`, `insertHeaderContent()`, `removeHeaderContent()` |
| `landmarkInfo` | `sap.m.PageAccessibleLandmarkInfo` | 0..1 | prop `landmarkInfo`; ref API `getLandmarkInfo()` / `setLandmarkInfo()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `navButtonTap` | — | emit `navButtonTap`; ref API `attachNavButtonTap()` / `detachNavButtonTap()` |
| `navButtonPress` | — | emit `navButtonPress`; ref API `attachNavButtonPress()` / `detachNavButtonPress()` |

## Methods

All 206 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5PagePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
