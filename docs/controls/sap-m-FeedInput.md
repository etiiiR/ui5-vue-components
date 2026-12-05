# `sap.m.FeedInput` → `Ui5FeedInput`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5FeedInputMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5FeedInput.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `rows` | `int` | `2` | prop `rows`, `v-model:rows` |
| `showExceededText` | `boolean` | `false` | prop `showExceededText`, `v-model:showExceededText` |
| `maxLength` | `int` | `0` | prop `maxLength`, `v-model:maxLength` |
| `growing` | `boolean` | `false` | prop `growing`, `v-model:growing` |
| `growingMaxLines` | `int` | `0` | prop `growingMaxLines`, `v-model:growingMaxLines` |
| `placeholder` | `string` | `'Post something here'` | prop `placeholder`, `v-model:placeholder` |
| `value` | `string` | `''` | prop `value`, `v-model:value` |
| `icon` | `sap.ui.core.URI` | `''` | prop `icon`, `v-model:icon` |
| `iconDisplayShape` | `sap.m.AvatarShape` | `'Circle'` | prop `iconDisplayShape`, `v-model:iconDisplayShape` |
| `iconInitials` | `string` | `''` | prop `iconInitials`, `v-model:iconInitials` |
| `iconSize` | `sap.m.AvatarSize` | `'M'` | prop `iconSize`, `v-model:iconSize` |
| `showIcon` | `boolean` | `true` | prop `showIcon`, `v-model:showIcon` |
| `iconDensityAware` (deprecated since 1.88.0) | `boolean` | `true` | prop `iconDensityAware`, `v-model:iconDensityAware` |
| `buttonTooltip` | `any` | `'Submit'` | prop `buttonTooltip`, `v-model:buttonTooltip` |
| `ariaLabelForPicture` (deprecated since 1.88.0) | `string` | `''` | prop `ariaLabelForPicture`, `v-model:ariaLabelForPicture` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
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
| `actions` | `sap.ui.core.Control` | 0..n | prop `actions`; ref API `getActions()`, `addAction()`, `insertAction()`, `removeAction()` |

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
| `post` | `value` | emit `post`; ref API `attachPost()` / `detachPost()` |

## Methods

All 189 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5FeedInputPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
