# `sap.m.PlanningCalendar` → `Ui5PlanningCalendar`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5PlanningCalendarMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5PlanningCalendar.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `startDate` | `object` | `null` | prop `startDate`, `v-model:startDate` |
| `viewKey` | `string` | `'Hour'` | prop `viewKey`, `v-model:viewKey` |
| `singleSelection` | `boolean` | `true` | prop `singleSelection` |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width` |
| `height` | `sap.ui.core.CSSSize` | `''` | prop `height` |
| `showIntervalHeaders` | `boolean` | `true` | prop `showIntervalHeaders` |
| `showEmptyIntervalHeaders` | `boolean` | `true` | prop `showEmptyIntervalHeaders` |
| `showRowHeaders` | `boolean` | `true` | prop `showRowHeaders` |
| `noDataText` | `string` | `''` | prop `noDataText` |
| `groupAppointmentsMode` | `sap.ui.unified.GroupAppointmentsMode` | `'Collapsed'` | ref API `getGroupAppointmentsMode()` / `setGroupAppointmentsMode()` |
| `appointmentsReducedHeight` (deprecated since 1.119) | `boolean` | `false` | ref API `getAppointmentsReducedHeight()` / `setAppointmentsReducedHeight()` |
| `appointmentHeight` | `sap.ui.unified.CalendarAppointmentHeight` | `'Regular'` | ref API `getAppointmentHeight()` / `setAppointmentHeight()` |
| `appointmentRoundWidth` | `sap.ui.unified.CalendarAppointmentRoundWidth` | `'None'` | ref API `getAppointmentRoundWidth()` / `setAppointmentRoundWidth()` |
| `appointmentsVisualization` | `sap.ui.unified.CalendarAppointmentVisualization` | `'Standard'` | ref API `getAppointmentsVisualization()` / `setAppointmentsVisualization()` |
| `minDate` | `object` | `null` | prop `minDate` |
| `maxDate` | `object` | `null` | prop `maxDate` |
| `showDayNamesLine` | `boolean` | `false` | prop `showDayNamesLine` |
| `showWeekNumbers` | `boolean` | `false` | prop `showWeekNumbers` |
| `builtInViews` | `string[]` | `[]` | ref API `getBuiltInViews()` / `setBuiltInViews()` |
| `stickyHeader` | `boolean` | `false` | prop `stickyHeader` |
| `firstDayOfWeek` | `int` | `-1` | ref API `getFirstDayOfWeek()` / `setFirstDayOfWeek()` |
| `calendarWeekNumbering` | `sap.base.i18n.date.CalendarWeekNumbering` | `null` | ref API `getCalendarWeekNumbering()` / `setCalendarWeekNumbering()` |
| `primaryCalendarType` | `sap.base.i18n.date.CalendarType` | `null` | ref API `getPrimaryCalendarType()` / `setPrimaryCalendarType()` |
| `secondaryCalendarType` | `sap.base.i18n.date.CalendarType` | `null` | ref API `getSecondaryCalendarType()` / `setSecondaryCalendarType()` |
| `multipleAppointmentsSelection` | `boolean` | `false` | ref API `getMultipleAppointmentsSelection()` / `setMultipleAppointmentsSelection()` |
| `iconShape` | `sap.m.AvatarShape` | `'Circle'` | ref API `getIconShape()` / `setIconShape()` |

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
| `rows` | `sap.m.PlanningCalendarRow` | 0..n | prop `rows`; ref API `getRows()`, `addRow()`, `insertRow()`, `removeRow()` |
| `views` | `sap.m.PlanningCalendarView` | 0..n | prop `views`; ref API `getViews()`, `addView()`, `insertView()`, `removeView()` |
| `specialDates` | `sap.ui.unified.DateTypeRange` | 0..n | ref API `getSpecialDates()`, `addSpecialDate()`, `insertSpecialDate()`, `removeSpecialDate()` |
| `toolbarContent` | `sap.ui.core.Control` | 0..n | slot `toolbarContent`; ref API `getToolbarContent()`, `addToolbarContent()`, `insertToolbarContent()`, `removeToolbarContent()` |
| `noData` | `sap.ui.core.Control` | 0..1 | ref API `getNoData()` / `setNoData()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | prop `ariaLabelledBy` (control IDs) |
| `legend` | `sap.ui.unified.CalendarLegend` | 0..1 | ref API `getLegend()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `appointmentSelect` | `appointment`, `appointments`, `multiSelect`, `domRefId` | emit `appointmentSelect`; ref API `attachAppointmentSelect()` / `detachAppointmentSelect()` |
| `intervalSelect` | `startDate`, `endDate`, `subInterval`, `row` | emit `intervalSelect`; ref API `attachIntervalSelect()` / `detachIntervalSelect()` |
| `rowSelectionChange` | `rows` | emit `rowSelectionChange`; ref API `attachRowSelectionChange()` / `detachRowSelectionChange()` |
| `startDateChange` | — | emit `startDateChange`; ref API `attachStartDateChange()` / `detachStartDateChange()` |
| `viewChange` | — | emit `viewChange`; ref API `attachViewChange()` / `detachViewChange()` |
| `rowHeaderClick` | `headerId`, `row` | emit `rowHeaderClick`; ref API `attachRowHeaderClick()` / `detachRowHeaderClick()` |
| `rowHeaderPress` | `headerId`, `row` | emit `rowHeaderPress`; ref API `attachRowHeaderPress()` / `detachRowHeaderPress()` |

## Methods

All 259 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5PlanningCalendarPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
