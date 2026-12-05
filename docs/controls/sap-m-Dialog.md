# `sap.m.Dialog` → `Ui5Dialog`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5DialogMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Dialog.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon`, `v-model:icon` |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `showHeader` | `boolean` | `true` | prop `showHeader`, `v-model:showHeader` |
| `type` | `sap.m.DialogType` | `'Standard'` | prop `type`, `v-model:type` |
| `state` | `sap.ui.core.ValueState` | `'None'` | prop `state`, `v-model:state` |
| `stretchOnPhone` (deprecated) | `boolean` | `false` | prop `stretchOnPhone`, `v-model:stretchOnPhone` |
| `stretch` | `boolean` | `false` | prop `stretch`, `v-model:stretch` |
| `contentWidth` | `sap.ui.core.CSSSize` | `''` | prop `contentWidth`, `v-model:contentWidth` |
| `contentHeight` | `sap.ui.core.CSSSize` | `''` | prop `contentHeight`, `v-model:contentHeight` |
| `horizontalScrolling` | `boolean` | `true` | prop `horizontalScrolling`, `v-model:horizontalScrolling` |
| `verticalScrolling` | `boolean` | `true` | prop `verticalScrolling`, `v-model:verticalScrolling` |
| `resizable` | `boolean` | `false` | prop `resizable`, `v-model:resizable` |
| `draggable` | `boolean` | `false` | prop `draggable`, `v-model:draggable` |
| `escapeHandler` | `function` | `null` | prop `escapeHandler`, `v-model:escapeHandler` |
| `closeOnNavigation` | `boolean` | `true` | prop `closeOnNavigation`, `v-model:closeOnNavigation` |
| `titleAlignment` | `sap.m.TitleAlignment` | `'Auto'` | prop `titleAlignment`, `v-model:titleAlignment` |
| `showFullScreenButton` | `boolean` | `false` | prop `showFullScreenButton`, `v-model:showFullScreenButton` |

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
| `content` | `sap.ui.core.Control` | 0..n | prop `content`; ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |
| `subHeader` | `sap.m.IBar` | 0..1 | prop `subHeader`; ref API `getSubHeader()` / `setSubHeader()` |
| `customHeader` | `sap.m.IBar` | 0..1 | prop `customHeader`; ref API `getCustomHeader()` / `setCustomHeader()` |
| `beginButton` | `sap.m.Button` | 0..1 | prop `beginButton`; ref API `getBeginButton()` / `setBeginButton()` |
| `endButton` | `sap.m.Button` | 0..1 | prop `endButton`; ref API `getEndButton()` / `setEndButton()` |
| `buttons` | `sap.m.Button` | 0..n | slot `buttons`; prop `buttons`; ref API `getButtons()`, `addButton()`, `insertButton()`, `removeButton()` |
| `footer` | `sap.m.Toolbar` | 0..1 | prop `footer`; ref API `getFooter()` / `setFooter()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `leftButton` | `sap.m.Button` | 0..1 | ref API `getLeftButton()` |
| `rightButton` | `sap.m.Button` | 0..1 | ref API `getRightButton()` |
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
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `beforeOpen` | — | emit `beforeOpen`; ref API `attachBeforeOpen()` / `detachBeforeOpen()` |
| `afterOpen` | — | emit `afterOpen`; ref API `attachAfterOpen()` / `detachAfterOpen()` |
| `beforeClose` | `origin` | emit `beforeClose`; ref API `attachBeforeClose()` / `detachBeforeClose()` |
| `afterClose` | `origin` | emit `afterClose`; ref API `attachAfterClose()` / `detachAfterClose()` |

## Methods

All 243 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5DialogPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
