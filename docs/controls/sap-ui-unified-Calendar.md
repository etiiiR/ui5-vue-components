# `sap.ui.unified.Calendar` → `Ui5Calendar`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5CalendarMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5Calendar.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `intervalSelection` | `boolean` | `false` | prop `intervalSelection`, `v-model:intervalSelection` |
| `singleSelection` | `boolean` | `true` | prop `singleSelection`, `v-model:singleSelection` |
| `months` | `int` | `1` | prop `months`, `v-model:months` |
| `firstDayOfWeek` | `int` | `-1` | prop `firstDayOfWeek`, `v-model:firstDayOfWeek` |
| `nonWorkingDays` | `int[]` | `null` | prop `nonWorkingDays`, `v-model:nonWorkingDays` |
| `primaryCalendarType` | `sap.base.i18n.date.CalendarType` | `null` | prop `primaryCalendarType`, `v-model:primaryCalendarType` |
| `secondaryCalendarType` | `sap.base.i18n.date.CalendarType` | `null` | prop `secondaryCalendarType`, `v-model:secondaryCalendarType` |
| `showWeekNumbers` | `boolean` | `true` | prop `showWeekNumbers`, `v-model:showWeekNumbers` |
| `showWeekNumbersHeader` | `boolean` | `false` | prop `showWeekNumbersHeader`, `v-model:showWeekNumbersHeader` |
| `showCurrentDateButton` | `boolean` | `false` | prop `showCurrentDateButton`, `v-model:showCurrentDateButton` |
| `calendarWeekNumbering` | `sap.base.i18n.date.CalendarWeekNumbering` | `null` | prop `calendarWeekNumbering`, `v-model:calendarWeekNumbering` |
| `initialFocusedDate` | `object` | `null` | prop `initialFocusedDate`, `v-model:initialFocusedDate` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width`, `v-model:width` |
| `minDate` | `object` | `null` | prop `minDate`, `v-model:minDate` |
| `maxDate` | `object` | `null` | prop `maxDate`, `v-model:maxDate` |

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
| `customData` | `sap.ui.core.CustomData` | 0..n | prop `customData`; ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | prop `layoutData`; ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | prop `dependents`; ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | prop `dragDropConfig`; ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `selectedDates` | `sap.ui.unified.DateRange` | 0..n | prop `selectedDates`; ref API `getSelectedDates()`, `addSelectedDate()`, `insertSelectedDate()`, `removeSelectedDate()` |
| `specialDates` | `sap.ui.unified.DateTypeRange` | 0..n | prop `specialDates`; ref API `getSpecialDates()`, `addSpecialDate()`, `insertSpecialDate()`, `removeSpecialDate()` |
| `disabledDates` | `sap.ui.unified.DateRange` | 0..n | prop `disabledDates`; ref API `getDisabledDates()`, `addDisabledDate()`, `insertDisabledDate()`, `removeDisabledDate()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | prop `fieldHelpDisplay` (control IDs) |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `legend` | `sap.ui.unified.CalendarLegend` | 0..1 | prop `legend` (control IDs) |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | emit `validateFieldGroup`; ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `select` | — | emit `select`; ref API `attachSelect()` / `detachSelect()` |
| `cancel` | — | emit `cancel`; ref API `attachCancel()` / `detachCancel()` |
| `startDateChange` | — | emit `startDateChange`; ref API `attachStartDateChange()` / `detachStartDateChange()` |
| `weekNumberSelect` (preventable) | `weekNumber`, `weekDays` | emit `weekNumberSelect`; ref API `attachWeekNumberSelect()` / `detachWeekNumberSelect()` |

## Methods

All 216 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5CalendarPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
