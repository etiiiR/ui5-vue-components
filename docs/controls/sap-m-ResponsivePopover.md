# `sap.m.ResponsivePopover` → `Ui5ResponsivePopover`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ResponsivePopoverMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ResponsivePopover.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `placement` | `sap.m.PlacementType` | `'Right'` | prop `placement` |
| `showHeader` | `boolean` | `true` | prop `showHeader` |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon` |
| `modal` | `boolean` | `false` | prop `modal` |
| `offsetX` | `int` | `0` | prop `offsetX` |
| `offsetY` | `int` | `0` | prop `offsetY` |
| `showArrow` | `boolean` | `true` | prop `showArrow` |
| `contentWidth` | `sap.ui.core.CSSSize` | `''` | prop `contentWidth` |
| `contentHeight` | `sap.ui.core.CSSSize` | `''` | prop `contentHeight` |
| `horizontalScrolling` | `boolean` | `true` | prop `horizontalScrolling` |
| `verticalScrolling` | `boolean` | `true` | prop `verticalScrolling` |
| `showCloseButton` | `boolean` | `true` | prop `showCloseButton` |
| `resizable` | `boolean` | `false` | prop `resizable` |
| `titleAlignment` | `sap.m.TitleAlignment` | `'Auto'` | prop `titleAlignment` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked` |
| `busy` | `boolean` | `false` | prop `busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `content` | `sap.ui.core.Control` | 0..n | ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |
| `customHeader` | `sap.m.IBar` | 0..1 | ref API `getCustomHeader()` / `setCustomHeader()` |
| `subHeader` | `sap.m.IBar` | 0..1 | ref API `getSubHeader()` / `setSubHeader()` |
| `beginButton` | `sap.m.Button` | 0..1 | ref API `getBeginButton()` / `setBeginButton()` |
| `endButton` | `sap.m.Button` | 0..1 | ref API `getEndButton()` / `setEndButton()` |
| `footer` | `sap.m.Toolbar` | 0..1 | ref API `getFooter()` / `setFooter()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `initialFocus` | `sap.ui.core.Control` | 0..1 | prop `initialFocus` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `beforeOpen` | `openBy` | emit `beforeOpen`; ref API `attachBeforeOpen()` / `detachBeforeOpen()` |
| `afterOpen` | `openBy` | emit `afterOpen`; ref API `attachAfterOpen()` / `detachAfterOpen()` |
| `beforeClose` | `openBy`, `origin` | emit `beforeClose`; ref API `attachBeforeClose()` / `detachBeforeClose()` |
| `afterClose` | `openBy`, `origin` | emit `afterClose`; ref API `attachAfterClose()` / `detachAfterClose()` |

## Methods

All 223 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ResponsivePopoverPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
