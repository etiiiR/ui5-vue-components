# `sap.m.InputListItem` → `Ui5InputListItem`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5InputListItemMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5InputListItem.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.ListItemBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `label` | `string` | `''` | prop `label`, `v-model:label` |
| `labelTextDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `labelTextDirection`, `v-model:labelTextDirection` |
| `contentSize` | `sap.m.InputListItemContentSize` | `'L'` | prop `contentSize`, `v-model:contentSize` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `type` | `sap.m.ListType` | `'Inactive'` | prop `type`, `v-model:type` |
| `unread` | `boolean` | `false` | prop `unread`, `v-model:unread` |
| `selected` | `boolean` | `false` | prop `selected`, `v-model:selected` |
| `counter` | `int` | `0` | prop `counter`, `v-model:counter` |
| `highlight` | `string` | `'None'` | prop `highlight`, `v-model:highlight` |
| `highlightText` | `string` | `''` | prop `highlightText`, `v-model:highlightText` |
| `navigated` | `boolean` | `false` | prop `navigated`, `v-model:navigated` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `actions` | `sap.m.ListItemActionBase` | 0..n | ref API `getActions()`, `addAction()`, `insertAction()`, `removeAction()` |
| `content` | `sap.ui.core.Control` | 0..n | ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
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
| `tap` | — | emit `tap`; ref API `attachTap()` / `detachTap()` |
| `detailTap` | — | emit `detailTap`; ref API `attachDetailTap()` / `detachDetailTap()` |
| `press` | — | emit `press`; ref API `attachPress()` / `detachPress()` |
| `detailPress` | — | emit `detailPress`; ref API `attachDetailPress()` / `detachDetailPress()` |

## Methods

All 202 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5InputListItemPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
