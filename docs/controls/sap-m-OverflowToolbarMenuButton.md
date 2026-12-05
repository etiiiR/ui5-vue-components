# `sap.m.OverflowToolbarMenuButton` → `Ui5OverflowToolbarMenuButton`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5OverflowToolbarMenuButtonMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5OverflowToolbarMenuButton.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.MenuButton`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `text` | `string` | `''` | prop `text` |
| `type` | `sap.m.ButtonType` | `'Default'` | prop `type` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width` |
| `enabled` | `boolean` | `true` | prop `enabled` |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon` |
| `activeIcon` | `sap.ui.core.URI` | `''` | prop `activeIcon` |
| `iconDensityAware` | `boolean` | `true` | prop `iconDensityAware` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection` |
| `buttonMode` | `sap.m.MenuButtonMode` | `'Regular'` | prop `buttonMode` |
| `menuPosition` | `sap.ui.core.Popup.Dock` | `'BeginBottom'` | prop `menuPosition` |
| `useDefaultActionOnly` | `boolean` | `false` | prop `useDefaultActionOnly` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `menu` | `sap.m.Menu` | 0..1 | prop `menu`; ref API `getMenu()` / `setMenu()` |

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
| `defaultAction` | — | ref API `attachDefaultAction()` / `detachDefaultAction()` |
| `beforeMenuOpen` | — | ref API `attachBeforeMenuOpen()` / `detachBeforeMenuOpen()` |

## Methods

All 189 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5OverflowToolbarMenuButtonPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
