import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.unified.Calendar metadata implemented by Ui5Calendar. */
export const ui5CalendarMetadata = createMetadata(
  'sap.ui.unified.Calendar',
  'sap.ui.unified',
  ui5ControlMetadata,
  {
    intervalSelection: { name: 'intervalSelection', type: 'boolean', defaultValue: false, group: 'Behavior' },
    singleSelection: { name: 'singleSelection', type: 'boolean', defaultValue: true, group: 'Behavior' },
    months: { name: 'months', type: 'int', defaultValue: 1, group: 'Appearance', since: '1.28.0' },
    firstDayOfWeek: { name: 'firstDayOfWeek', type: 'int', defaultValue: -1, group: 'Appearance', since: '1.28.9' },
    nonWorkingDays: { name: 'nonWorkingDays', type: 'int[]', defaultValue: null, group: 'Appearance', since: '1.28.9' },
    primaryCalendarType: { name: 'primaryCalendarType', type: 'sap.base.i18n.date.CalendarType', defaultValue: null, group: 'Appearance', since: '1.34.0' },
    secondaryCalendarType: { name: 'secondaryCalendarType', type: 'sap.base.i18n.date.CalendarType', defaultValue: null, group: 'Appearance', since: '1.34.0' },
    showWeekNumbers: { name: 'showWeekNumbers', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.48.0' },
    showWeekNumbersHeader: { name: 'showWeekNumbersHeader', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.151.0' },
    showCurrentDateButton: { name: 'showCurrentDateButton', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.95.0' },
    calendarWeekNumbering: { name: 'calendarWeekNumbering', type: 'sap.base.i18n.date.CalendarWeekNumbering', defaultValue: null, group: 'Appearance', since: '1.108.0' },
    initialFocusedDate: { name: 'initialFocusedDate', type: 'object', defaultValue: null, group: 'Data', since: '1.111.0' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension', since: '1.38.0' },
    minDate: { name: 'minDate', type: 'object', defaultValue: null, group: 'Misc', since: '1.38.0' },
    maxDate: { name: 'maxDate', type: 'object', defaultValue: null, group: 'Misc', since: '1.38.0' },
  },
  {
    selectedDates: { name: 'selectedDates', type: 'sap.ui.unified.DateRange', multiple: true, singularName: 'selectedDate' },
    specialDates: { name: 'specialDates', type: 'sap.ui.unified.DateTypeRange', multiple: true, singularName: 'specialDate' },
    disabledDates: { name: 'disabledDates', type: 'sap.ui.unified.DateRange', multiple: true, singularName: 'disabledDate' },
  },
  {
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.28.0' },
    legend: { name: 'legend', type: 'sap.ui.unified.CalendarLegend', multiple: false, since: '1.38.5' },
  },
  {
    select: { name: 'select', type: 'sap.ui.base.Event', parameters: {} },
    cancel: { name: 'cancel', type: 'sap.ui.base.Event', parameters: {} },
    startDateChange: { name: 'startDateChange', type: 'sap.ui.base.Event', since: '1.34.0', parameters: {} },
    weekNumberSelect: {
      name: 'weekNumberSelect',
      type: 'sap.ui.base.Event',
      since: '1.56.0',
      allowPreventDefault: true,
      parameters: {
        weekNumber: { name: 'weekNumber', type: 'int' },
        weekDays: { name: 'weekDays', type: 'sap.ui.unified.DateRange' },
      },
    },
  },
  {},
  ['displayDate', 'focusDate', 'getStartDate'],
  { stereotype: 'control' },
)
