# `sap.m.DynamicDateRange` → `Ui5DynamicDateRange`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5DynamicDateRangeMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5DynamicDateRange.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.ui.core.Control`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `width` | `sap.ui.core.CSSSize` | `''` | prop `width` |
| `enabled` | `boolean` | `true` | prop `enabled` |
| `valueState` | `sap.ui.core.ValueState` | `'None'` | prop `valueState` |
| `name` | `string` | `''` | prop `name` |
| `placeholder` | `string` | `''` | prop `placeholder` |
| `editable` | `boolean` | `true` | prop `editable` |
| `valueStateText` | `string` | `''` | prop `valueStateText` |
| `required` | `boolean` | `false` | prop `required` |
| `enableGroupHeaders` | `boolean` | `true` | prop `enableGroupHeaders` |
| `standardOptions` | `string[]` | `["DATE","TODAY","YESTERDAY","TOMORROW","FIRSTDAYWEEK","LASTDAYWEEK","FIRSTDAYMONTH","LASTDAYMONTH","FIRSTDAYQUARTER","LASTDAYQUARTER","FIRSTDAYYEAR","LASTDAYYEAR","DATERANGE","DATETIMERANGE","FROM","TO","FROMDATETIME","TODATETIME","YEARTODATE","DATETOYEAR","LASTMINUTES","LASTHOURS","LASTDAYS","LASTWEEKS","LASTMONTHS","LASTQUARTERS","LASTYEARS","LASTMINUTESINCLUDED","LASTHOURSINCLUDED","LASTDAYSINCLUDED","LASTWEEKSINCLUDED","LASTMONTHSINCLUDED","LASTQUARTERSINCLUDED","LASTYEARSINCLUDED","NEXTMINUTES","NEXTHOURS","NEXTDAYS","NEXTWEEKS","NEXTMONTHS","NEXTQUARTERS","NEXTYEARS","NEXTMINUTESINCLUDED","NEXTHOURSINCLUDED","NEXTDAYSINCLUDED","NEXTWEEKSINCLUDED","NEXTMONTHSINCLUDED","NEXTQUARTERSINCLUDED","NEXTYEARSINCLUDED","TODAYFROMTO","THISWEEK","LASTWEEK","NEXTWEEK","SPECIFICMONTH","SPECIFICMONTHINYEAR","THISMONTH","LASTMONTH","NEXTMONTH","THISQUARTER","LASTQUARTER","NEXTQUARTER","QUARTER1","QUARTER2","QUARTER3","QUARTER4","THISYEAR","LASTYEAR","NEXTYEAR","DATETIME"]` | prop `standardOptions` |
| `hideInput` | `boolean` | `false` | prop `hideInput` |
| `calendarWeekNumbering` | `sap.base.i18n.date.CalendarWeekNumbering` | `null` | ref API `getCalendarWeekNumbering()` / `setCalendarWeekNumbering()` |
| `showClearIcon` | `boolean` | `false` | prop `showClearIcon` |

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
| `customOptions` | `sap.m.DynamicDateOption` | 0..n | ref API `getCustomOptions()`, `addCustomOption()`, `insertCustomOption()`, `removeCustomOption()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | ref API `getAriaLabelledBy()` |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | ref API `getAriaDescribedBy()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `change` | `value`, `valid` | emit `change`; ref API `attachChange()` / `detachChange()` |

## Methods

All 199 public and inherited SAPUI5 methods are callable on the component's template ref.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5DynamicDateRangePublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
