# `sap.m.Popover` → `Ui5Popover`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5PopoverMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Popover.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `placement` | `sap.m.PlacementType` | `'Right'` | prop `placement`, `v-model:placement` |
| `showHeader` | `boolean` | `true` | prop `showHeader`, `v-model:showHeader` |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `titleAlignment` | `sap.m.TitleAlignment` | `'Auto'` | prop `titleAlignment`, `v-model:titleAlignment` |
| `modal` | `boolean` | `false` | prop `modal`, `v-model:modal` |
| `offsetX` | `int` | `0` | prop `offsetX`, `v-model:offsetX` |
| `offsetY` | `int` | `0` | prop `offsetY`, `v-model:offsetY` |
| `showArrow` | `boolean` | `true` | prop `showArrow`, `v-model:showArrow` |
| `bounce` (deprecated) | `boolean` | `false` | prop `bounce`, `v-model:bounce` |
| `resizable` | `boolean` | `false` | prop `resizable`, `v-model:resizable` |
| `contentWidth` | `sap.ui.core.CSSSize` | `''` | prop `contentWidth`, `v-model:contentWidth` |
| `contentMinWidth` | `sap.ui.core.CSSSize` | `''` | prop `contentMinWidth`, `v-model:contentMinWidth` |
| `contentHeight` | `sap.ui.core.CSSSize` | `''` | prop `contentHeight`, `v-model:contentHeight` |
| `maxHeight` | `sap.ui.core.CSSSize` | `''` | prop `maxHeight`, `v-model:maxHeight` |
| `verticalScrolling` | `boolean` | `true` | prop `verticalScrolling`, `v-model:verticalScrolling` |
| `horizontalScrolling` | `boolean` | `true` | prop `horizontalScrolling`, `v-model:horizontalScrolling` |
| `enableScrolling` (deprecated) | `boolean` | `true` | prop `enableScrolling`, `v-model:enableScrolling` |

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
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `content` | `sap.ui.core.Control` | 0..n | default slot; prop `content`; ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |
| `customHeader` | `sap.ui.core.Control` | 0..1 | slot `customHeader`; prop `customHeader`; ref API `getCustomHeader()` / `setCustomHeader()` |
| `subHeader` | `sap.ui.core.Control` | 0..1 | slot `subHeader`; prop `subHeader`; ref API `getSubHeader()` / `setSubHeader()` |
| `footer` | `sap.ui.core.Control` | 0..1 | slot `footer`; prop `footer`; ref API `getFooter()` / `setFooter()` |
| `beginButton` | `sap.ui.core.Control` | 0..1 | slot `beginButton`; prop `beginButton`; ref API `getBeginButton()` / `setBeginButton()` |
| `endButton` | `sap.ui.core.Control` | 0..1 | slot `endButton`; prop `endButton`; ref API `getEndButton()` / `setEndButton()` |
| `initialFocus` | `sap.ui.core.Control` | 0..1 | prop `initialFocus`; ref API `getInitialFocus()` / `setInitialFocus()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `leftButton` | `sap.m.Button` | 0..1 | prop `leftButton` (control IDs) |
| `rightButton` | `sap.m.Button` | 0..1 | prop `rightButton` (control IDs) |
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
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `afterOpen` | `openBy` | emit `afterOpen`; ref API `attachAfterOpen()` / `detachAfterOpen()` |
| `afterClose` | `openBy` | emit `afterClose`; ref API `attachAfterClose()` / `detachAfterClose()` |
| `beforeOpen` | `openBy` | emit `beforeOpen`; ref API `attachBeforeOpen()` / `detachBeforeOpen()` |
| `beforeClose` | `openBy` | emit `beforeClose`; ref API `attachBeforeClose()` / `detachBeforeClose()` |

## Methods

All 234 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5PopoverPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
