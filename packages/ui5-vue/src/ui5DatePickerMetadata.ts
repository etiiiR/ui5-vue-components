import { ui5DateTimeFieldMetadata } from './ui5DateTimeFieldMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

/** DatePicker metadata from OpenUI5 1.153.0, represented by the Vue component. */
export const ui5DatePickerMetadata = createMetadata(
  'sap.m.DatePicker',
  'sap.m',
  ui5DateTimeFieldMetadata,
  {
    displayFormat: { name: 'displayFormat', type: 'string', defaultValue: '', group: 'Appearance' },
    displayFormatType: { name: 'displayFormatType', type: 'string', defaultValue: '', group: 'Appearance', since: '1.28.6' },
    minDate: { name: 'minDate', type: 'object', defaultValue: null, group: 'Behavior' },
    maxDate: { name: 'maxDate', type: 'object', defaultValue: null, group: 'Behavior' },
    showFooter: { name: 'showFooter', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.70' },
    showCurrentDateButton: { name: 'showCurrentDateButton', type: 'boolean', defaultValue: false, group: 'Behavior' },
    hideInput: { name: 'hideInput', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.97' },
    calendarWeekNumbering: { name: 'calendarWeekNumbering', type: 'sap.base.i18n.date.CalendarWeekNumbering', defaultValue: null, group: 'Appearance', since: '1.108.0' },
    secondaryCalendarType: { name: 'secondaryCalendarType', type: 'sap.base.i18n.date.CalendarType', defaultValue: null, group: 'Appearance', since: '1.34.1' },
  },
  {
    specialDates: { name: 'specialDates', type: 'sap.ui.unified.DateTypeRange', multiple: true, singularName: 'specialDate' },
  },
  {
    legend: { name: 'legend', type: 'sap.ui.core.Control', multiple: false, defaultValue: null, since: '1.38.5' },
  },
  {
    input: { name: 'input', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'string' }, originalEvent: { name: 'originalEvent', type: 'object' } } },
    change: { name: 'change', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'string' }, valid: { name: 'valid', type: 'boolean' }, originalEvent: { name: 'originalEvent', type: 'object' } } },
    open: { name: 'open', type: 'sap.ui.base.Event', parameters: {} },
    close: { name: 'close', type: 'sap.ui.base.Event', parameters: {} },
    navigate: { name: 'navigate', type: 'sap.ui.base.Event', parameters: { dateRange: { name: 'dateRange', type: 'sap.ui.unified.DateRange' }, afterPopupOpened: { name: 'afterPopupOpened', type: 'boolean' } } },
    afterValueHelpOpen: { name: 'afterValueHelpOpen', type: 'sap.ui.base.Event', parameters: {} },
    afterValueHelpClose: { name: 'afterValueHelpClose', type: 'sap.ui.base.Event', parameters: {} },
  },
  {},
  ['getAccessibilityInfo', 'isValidValue', 'getDisplayFormatType'],
  { stereotype: 'control' },
)
