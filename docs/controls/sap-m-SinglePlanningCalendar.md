# `sap.m.SinglePlanningCalendar` → `Ui5SinglePlanningCalendar`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5SinglePlanningCalendarMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5SinglePlanningCalendar.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `title` | `string` | `''` | prop `title` |
| `startDate` | `object` | `null` | prop `startDate`, `v-model:startDate` |
| `startHour` | `int` | `0` | prop `startHour`, `v-model:startHour` |
| `endHour` | `int` | `24` | prop `endHour`, `v-model:endHour` |
| `fullDay` | `boolean` | `true` | prop `fullDay`, `v-model:fullDay` |
| `stickyMode` | `sap.m.PlanningCalendarStickyMode` | `'None'` | ref API `getStickyMode()` / `setStickyMode()` |
| `scaleFactor` | `float` | `1` | ref API `getScaleFactor()` / `setScaleFactor()` |
| `enableAppointmentsDragAndDrop` | `boolean` | `false` | prop `enableAppointmentsDragAndDrop`, `v-model:enableAppointmentsDragAndDrop` |
| `enableAppointmentsResize` | `boolean` | `false` | prop `enableAppointmentsResize`, `v-model:enableAppointmentsResize` |
| `enableAppointmentsCreate` | `boolean` | `false` | prop `enableAppointmentsCreate`, `v-model:enableAppointmentsCreate` |
| `firstDayOfWeek` | `int` | `-1` | ref API `getFirstDayOfWeek()` / `setFirstDayOfWeek()` |
| `calendarWeekNumbering` | `sap.base.i18n.date.CalendarWeekNumbering` | `'Default'` | ref API `getCalendarWeekNumbering()` / `setCalendarWeekNumbering()` |
| `dateSelectionMode` | `sap.m.SinglePlanningCalendarSelectionMode` | `'SingleSelect'` | ref API `getDateSelectionMode()` / `setDateSelectionMode()` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | ref API `getVisible()` / `setVisible()` |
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
| `actions` | `sap.ui.core.Control` | 0..n | slot `actions`; ref API `getActions()`, `addAction()`, `insertAction()`, `removeAction()` |
| `appointments` | `sap.ui.unified.CalendarAppointment` | 0..n | prop `appointments`; ref API `getAppointments()`, `addAppointment()`, `insertAppointment()`, `removeAppointment()` |
| `views` | `sap.m.SinglePlanningCalendarView` | 0..n | ref API `getViews()`, `addView()`, `insertView()`, `removeView()` |
| `specialDates` | `sap.ui.unified.DateTypeRange` | 0..n | prop `specialDates`; ref API `getSpecialDates()`, `addSpecialDate()`, `insertSpecialDate()`, `removeSpecialDate()` |
| `selectedDates` | `sap.ui.unified.DateRange` | 0..n | ref API `getSelectedDates()`, `addSelectedDate()`, `insertSelectedDate()`, `removeSelectedDate()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `selectedView` | `sap.m.SinglePlanningCalendarView` | 0..1 | ref API `getSelectedView()` |
| `legend` | `sap.m.PlanningCalendarLegend` | 0..1 | ref API `getLegend()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `appointmentSelect` | `appointment`, `appointments`, `originalEvent` | emit `appointmentSelect`; ref API `attachAppointmentSelect()` / `detachAppointmentSelect()` |
| `startDateChange` | `date` | emit `startDateChange`; ref API `attachStartDateChange()` / `detachStartDateChange()` |
| `viewChange` | — | emit `viewChange`; ref API `attachViewChange()` / `detachViewChange()` |
| `cellPress` | `startDate`, `endDate`, `originalEvent` | emit `cellPress`; ref API `attachCellPress()` / `detachCellPress()` |

## Methods

All 230 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5SinglePlanningCalendarPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
- `calendarWeekNumbering` is stored and reported, but week numbers are not rendered yet.
