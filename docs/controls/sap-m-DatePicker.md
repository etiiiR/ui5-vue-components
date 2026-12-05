# `sap.m.DatePicker` → `Ui5DatePicker`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5DatePickerMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5DatePicker.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.DateTimeField`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `displayFormat` | `string` | `''` | prop `displayFormat`, `v-model:displayFormat` |
| `displayFormatType` | `string` | `''` | prop `displayFormatType`, `v-model:displayFormatType` |
| `minDate` | `object` | `null` | prop `minDate`, `v-model:minDate` |
| `maxDate` | `object` | `null` | prop `maxDate`, `v-model:maxDate` |
| `showFooter` | `boolean` | `false` | prop `showFooter`, `v-model:showFooter` |
| `showCurrentDateButton` | `boolean` | `false` | prop `showCurrentDateButton`, `v-model:showCurrentDateButton` |
| `hideInput` | `boolean` | `false` | prop `hideInput`, `v-model:hideInput` |
| `calendarWeekNumbering` | `sap.base.i18n.date.CalendarWeekNumbering` | `null` | prop `calendarWeekNumbering`, `v-model:calendarWeekNumbering` |
| `secondaryCalendarType` | `sap.base.i18n.date.CalendarType` | `null` | prop `secondaryCalendarType`, `v-model:secondaryCalendarType` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | prop `blocked`, `v-model:blocked` |
| `busy` | `boolean` | `false` | prop `busy`, `v-model:busy` |
| `busyIndicatorDelay` | `int` | `1000` | prop `busyIndicatorDelay`, `v-model:busyIndicatorDelay` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | prop `busyIndicatorSize`, `v-model:busyIndicatorSize` |
| `visible` | `boolean` | `true` | prop `visible`, `v-model:visible` |
| `fieldGroupIds` | `string[]` | `[]` | prop `fieldGroupIds`, `v-model:fieldGroupIds` |
| `value` | `string` | `''` | ref API `getValue()` / `setValue()` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `enabled` | `boolean` | `true` | prop `enabled`, `v-model:enabled` |
| `valueState` | `sap.ui.core.ValueState` | `'None'` | prop `valueState`, `v-model:valueState` |
| `name` | `string` | `''` | prop `name`, `v-model:name` |
| `placeholder` | `string` | `''` | prop `placeholder`, `v-model:placeholder` |
| `editable` | `boolean` | `true` | prop `editable`, `v-model:editable` |
| `valueStateText` | `string` | `''` | prop `valueStateText`, `v-model:valueStateText` |
| `showValueStateMessage` | `boolean` | `true` | prop `showValueStateMessage`, `v-model:showValueStateMessage` |
| `textAlign` | `sap.ui.core.TextAlign` | `'Initial'` | prop `textAlign`, `v-model:textAlign` |
| `textDirection` | `sap.ui.core.TextDirection` | `'Inherit'` | prop `textDirection`, `v-model:textDirection` |
| `required` | `boolean` | `false` | prop `required`, `v-model:required` |
| `valueFormat` | `string` | `''` | prop `valueFormat`, `v-model:valueFormat` |
| `dateValue` | `object` | `null` | prop `dateValue`, `v-model:dateValue` |
| `initialFocusedDateValue` | `object` | `null` | prop `initialFocusedDateValue`, `v-model:initialFocusedDateValue` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | prop `tooltip`; ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | prop `dependents`; ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `formattedValueStateText` | `sap.m.FormattedText` | 0..1 | slot `formattedValueStateText`; prop `formattedValueStateText`; ref API `getFormattedValueStateText()` / `setFormattedValueStateText()` |
| `specialDates` | `sap.ui.unified.DateTypeRange` | 0..n | prop `specialDates`; ref API `getSpecialDates()`, `addSpecialDate()`, `insertSpecialDate()`, `removeSpecialDate()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | prop `ariaDescribedBy` (control IDs) |
| `legend` | `sap.ui.core.Control` | 0..1 | prop `legend` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `change` | `value`, `valid`, `originalEvent` | emit `change`; ref API `attachChange()` / `detachChange()` |
| `liveChange` | `value`, `previousValue` | emit `liveChange`; ref API `attachLiveChange()` / `detachLiveChange()` |
| `input` | `value`, `originalEvent` | emit `input`; ref API `attachInput()` / `detachInput()` |
| `open` | — | emit `open`; ref API `attachOpen()` / `detachOpen()` |
| `close` | — | emit `close`; ref API `attachClose()` / `detachClose()` |
| `navigate` | `dateRange`, `afterPopupOpened` | emit `navigate`; ref API `attachNavigate()` / `detachNavigate()` |
| `afterValueHelpOpen` | — | emit `afterValueHelpOpen`; ref API `attachAfterValueHelpOpen()` / `detachAfterValueHelpOpen()` |
| `afterValueHelpClose` | — | emit `afterValueHelpClose`; ref API `attachAfterValueHelpClose()` / `detachAfterValueHelpClose()` |

## Methods

All 243 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5DatePickerPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
