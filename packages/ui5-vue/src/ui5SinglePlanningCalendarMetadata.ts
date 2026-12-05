import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Initial SAP metadata slice for `sap.m.SinglePlanningCalendar`. */
export const ui5SinglePlanningCalendarMetadata = createMetadata(
  'sap.m.SinglePlanningCalendar',
  'sap.m',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: '', group: 'Appearance' },
    startDate: { name: 'startDate', type: 'object', defaultValue: null, group: 'Data' },
    startHour: { name: 'startHour', type: 'int', defaultValue: 0, group: 'Data' },
    endHour: { name: 'endHour', type: 'int', defaultValue: 24, group: 'Data' },
    fullDay: { name: 'fullDay', type: 'boolean', defaultValue: true, group: 'Data' },
    // Remaining SAPUI5 1.153 properties (types and runtime defaults verified against the runtime).
    stickyMode: { name: 'stickyMode', type: 'sap.m.PlanningCalendarStickyMode', defaultValue: 'None', group: 'Behavior' },
    scaleFactor: { name: 'scaleFactor', type: 'float', defaultValue: 1, group: 'Data' },
    enableAppointmentsDragAndDrop: { name: 'enableAppointmentsDragAndDrop', type: 'boolean', defaultValue: false, group: 'Misc' },
    enableAppointmentsResize: { name: 'enableAppointmentsResize', type: 'boolean', defaultValue: false, group: 'Misc' },
    enableAppointmentsCreate: { name: 'enableAppointmentsCreate', type: 'boolean', defaultValue: false, group: 'Misc' },
    firstDayOfWeek: { name: 'firstDayOfWeek', type: 'int', defaultValue: -1, group: 'Appearance' },
    calendarWeekNumbering: { name: 'calendarWeekNumbering', type: 'sap.base.i18n.date.CalendarWeekNumbering', defaultValue: 'Default', group: 'Appearance' },
    dateSelectionMode: { name: 'dateSelectionMode', type: 'sap.m.SinglePlanningCalendarSelectionMode', defaultValue: 'SingleSelect', group: 'Behavior' },
  },
  {
    actions: { name: 'actions', type: 'sap.ui.core.Control', multiple: true, singularName: 'action' },
    appointments: { name: 'appointments', type: 'sap.ui.unified.CalendarAppointment', multiple: true, singularName: 'appointment', bindable: true },
    views: { name: 'views', type: 'sap.m.SinglePlanningCalendarView', multiple: true, singularName: 'view' },
    specialDates: { name: 'specialDates', type: 'sap.ui.unified.DateTypeRange', multiple: true, singularName: 'specialDate' },
    selectedDates: { name: 'selectedDates', type: 'sap.ui.unified.DateRange', multiple: true, singularName: 'selectedDate' },
  },
  {
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
    selectedView: { name: 'selectedView', type: 'sap.m.SinglePlanningCalendarView', multiple: false },
    legend: { name: 'legend', type: 'sap.m.PlanningCalendarLegend', multiple: false },
  },
  {
    appointmentSelect: { name: 'appointmentSelect', type: 'sap.ui.base.Event', parameters: { appointment: { name: 'appointment', type: 'sap.ui.unified.CalendarAppointment' }, appointments: { name: 'appointments', type: 'sap.ui.unified.CalendarAppointment[]' }, originalEvent: { name: 'originalEvent', type: 'object' } } },
    startDateChange: { name: 'startDateChange', type: 'sap.ui.base.Event', parameters: { date: { name: 'date', type: 'object' } } },
    viewChange: { name: 'viewChange', type: 'sap.ui.base.Event', parameters: {} },
    cellPress: { name: 'cellPress', type: 'sap.ui.base.Event', parameters: { startDate: { name: 'startDate', type: 'object' }, endDate: { name: 'endDate', type: 'object' }, originalEvent: { name: 'originalEvent', type: 'object' } } },
  },
  {},
  // Verified against the SAPUI5 1.153 runtime.
  ['setHeaderTitle', 'getSelectedDates', 'getSelectedAppointments', 'getViewByKey', 'getSelectedView', 'setSelectedView', 'setFirstDayOfWeek', 'setCalendarWeekNumbering'],
  { stereotype: 'control' },
)
