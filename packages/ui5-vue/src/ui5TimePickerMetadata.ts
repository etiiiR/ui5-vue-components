import { ui5DateTimeFieldMetadata } from './ui5DateTimeFieldMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

export const ui5TimePickerMetadata = createMetadata(
  'sap.m.TimePicker',
  'sap.m',
  ui5DateTimeFieldMetadata,
  {
    localeId: { name: 'localeId', type: 'string', defaultValue: null, group: 'Data' },
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Misc' },
    minutesStep: { name: 'minutesStep', type: 'int', defaultValue: 1, group: 'Misc', since: '1.40' },
    secondsStep: { name: 'secondsStep', type: 'int', defaultValue: 1, group: 'Misc', since: '1.40' },
    placeholderSymbol: { name: 'placeholderSymbol', type: 'string', defaultValue: '_', group: 'Misc' },
    mask: { name: 'mask', type: 'string', defaultValue: null, group: 'Misc' },
    maskMode: { name: 'maskMode', type: 'sap.m.TimePickerMaskMode', defaultValue: 'On', group: 'Misc', since: '1.54' },
    support2400: { name: 'support2400', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.54' },
    hideInput: { name: 'hideInput', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.97' },
    showCurrentTimeButton: { name: 'showCurrentTimeButton', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.98' },
  },
  {
    rules: { name: 'rules', type: 'sap.m.MaskInputRule', multiple: true, singularName: 'rule' },
    _picker: { name: '_picker', type: 'sap.m.ResponsivePopover', multiple: false, visibility: 'hidden' },
    _numPicker: { name: '_numPicker', type: 'sap.m.Popover', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    afterValueHelpOpen: { name: 'afterValueHelpOpen', type: 'sap.ui.base.Event', parameters: {} },
    afterValueHelpClose: { name: 'afterValueHelpClose', type: 'sap.ui.base.Event', parameters: {} },
    liveChange: { name: 'liveChange', type: 'sap.m.TimePicker.LiveChangeEvent', since: '1.104', parameters: { value: { name: 'value', type: 'string' }, previousValue: { name: 'previousValue', type: 'string' } } },
  },
  {},
  ['getValue', 'setValue', 'getMinutesStep', 'setMinutesStep', 'getSecondsStep', 'setSecondsStep', 'getSupport2400', 'setSupport2400', 'getShowCurrentTimeButton', 'setShowCurrentTimeButton', 'isOpen', 'open', 'openBy', 'close'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.ui.core.ISemanticFormContent', 'sap.m.IToolbarInteractiveControl', 'sap.ui.core.ILabelable'] },
)
