import { ui5DynamicDateRangeDefaultOptions } from './ui5DynamicDateRange'
import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5DynamicDateRangeMetadata = createMetadata(
  'sap.m.DynamicDateRange',
  'sap.m',
  ui5ControlMetadata,
  {
    value: { name: 'value', type: 'object', defaultValue: null, group: 'Data', visibility: 'hidden' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    valueState: { name: 'valueState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Appearance' },
    name: { name: 'name', type: 'string', defaultValue: null, group: 'Misc' },
    placeholder: { name: 'placeholder', type: 'string', defaultValue: null, group: 'Misc' },
    editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior' },
    valueStateText: { name: 'valueStateText', type: 'string', defaultValue: null, group: 'Misc' },
    required: { name: 'required', type: 'boolean', defaultValue: false, group: 'Misc' },
    enableGroupHeaders: { name: 'enableGroupHeaders', type: 'boolean', defaultValue: true, group: 'Behavior' },
    formatter: { name: 'formatter', type: 'object', defaultValue: null, visibility: 'hidden' },
    standardOptions: { name: 'standardOptions', type: 'string[]', defaultValue: [...ui5DynamicDateRangeDefaultOptions], group: 'Behavior' },
    hideInput: { name: 'hideInput', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.105' },
    calendarWeekNumbering: { name: 'calendarWeekNumbering', type: 'sap.base.i18n.date.CalendarWeekNumbering', defaultValue: null, group: 'Appearance', since: '1.111' },
    showClearIcon: { name: 'showClearIcon', type: 'boolean', defaultValue: false, since: '1.117' },
  },
  {
    customOptions: { name: 'customOptions', type: 'sap.m.DynamicDateOption', multiple: true },
    _input: { name: '_input', type: 'sap.m.Input', multiple: false, visibility: 'hidden' },
    _popup: { name: '_popup', type: 'sap.m.ResponsivePopover', multiple: false, visibility: 'hidden' },
  },
  {
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
  },
  {
    change: { name: 'change', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'object' }, valid: { name: 'valid', type: 'boolean' } } },
  },
  {},
  ['getValue', 'getFormatter', 'setFormatter', 'setShowClearIcon', 'setValue', 'open', 'addStandardOption', 'getOption', 'toDates', 'addGroup', 'setGroupHeader', 'removeCustomGroups'],
  { stereotype: 'control' },
)
