# `sap.m.ListItemAction` → `Ui5ListItemAction`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5ListItemActionMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5ListItemAction.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.ListItemActionBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `type` | `sap.m.ListItemActionType` | `'Custom'` | prop `type`, `v-model:type` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon`, `v-model:icon` |
| `text` | `string` | `''` | prop `text`, `v-model:text` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |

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

## Methods

All 123 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5ListItemActionPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
