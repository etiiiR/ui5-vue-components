# `sap.m.NotificationListGroup` → `Ui5NotificationListGroup`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5NotificationListGroupMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5NotificationListGroup.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.NotificationListBase`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `collapsed` | `boolean` | `false` | prop `collapsed`, `v-model:collapsed` |
| `autoPriority` | `boolean` | `true` | prop `autoPriority`, `v-model:autoPriority` |
| `showEmptyGroup` | `boolean` | `false` | prop `showEmptyGroup`, `v-model:showEmptyGroup` |
| `enableCollapseButtonWhenEmpty` | `boolean` | `false` | prop `enableCollapseButtonWhenEmpty`, `v-model:enableCollapseButtonWhenEmpty` |
| `showItemsCounter` | `boolean` | `true` | prop `showItemsCounter`, `v-model:showItemsCounter` |
| `authorName` (deprecated since 1.73) | `string` | `''` | prop `authorName` |
| `authorPicture` (deprecated since 1.73) | `sap.ui.core.URI` | — | prop `authorPicture` |
| `datetime` (deprecated since 1.73) | `string` | `''` | prop `datetime` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `type` | `sap.m.ListType` | `'Inactive'` | prop `type` |
| `unread` | `boolean` | `false` | prop `unread`, `v-model:unread` |
| `selected` | `boolean` | `false` | prop `selected` |
| `counter` | `int` | `0` | prop `counter` |
| `highlight` | `string` | `'None'` | prop `highlight` |
| `highlightText` | `string` | `''` | prop `highlightText` |
| `navigated` | `boolean` | `false` | prop `navigated` |
| `priority` | `sap.ui.core.Priority` | `'None'` | prop `priority`, `v-model:priority` |
| `title` | `string` | `''` | prop `title`, `v-model:title` |
| `showButtons` | `boolean` | `true` | prop `showButtons` |
| `showCloseButton` | `boolean` | `true` | prop `showCloseButton` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `actions` | `sap.m.ListItemActionBase` | 0..n | ref API `getActions()`, `addAction()`, `insertAction()`, `removeAction()` |
| `buttons` | `sap.m.Button` | 0..n | slot `buttons`; ref API `getButtons()`, `addButton()`, `insertButton()`, `removeButton()` |
| `items` | `sap.m.NotificationListItem` | 0..n | default slot; prop `items`; ref API `getItems()`, `addItem()`, `insertItem()`, `removeItem()` |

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
| `tap` | — | ref API `attachTap()` / `detachTap()` |
| `detailTap` | — | ref API `attachDetailTap()` / `detachDetailTap()` |
| `press` | — | ref API `attachPress()` / `detachPress()` |
| `detailPress` | — | ref API `attachDetailPress()` / `detachDetailPress()` |
| `close` | — | emit `close`; ref API `attachClose()` / `detachClose()` |
| `onCollapse` | `collapsed` | emit `onCollapse`; ref API `attachOnCollapse()` / `detachOnCollapse()` |

## Methods

All 231 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5NotificationListGroupPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
