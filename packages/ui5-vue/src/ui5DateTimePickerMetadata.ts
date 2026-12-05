import { ui5DatePickerMetadata } from './ui5DatePickerMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

/** Vue-facing metadata for sap.m.DateTimePicker. */
export const ui5DateTimePickerMetadata = createMetadata(
  'sap.m.DateTimePicker',
  'sap.m',
  ui5DatePickerMetadata,
  {
    minutesStep: { name: 'minutesStep', type: 'int', defaultValue: 1, group: 'Misc', since: '1.56' },
    secondsStep: { name: 'secondsStep', type: 'int', defaultValue: 1, group: 'Misc', since: '1.56' },
    showCurrentTimeButton: { name: 'showCurrentTimeButton', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.98' },
    showTimezone: { name: 'showTimezone', type: 'boolean', group: 'Behavior', since: '1.99' },
    timezone: { name: 'timezone', type: 'string', group: 'Data', since: '1.99' },
    showFooter: { name: 'showFooter', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.70' },
  },
  {},
  {},
  {},
  {},
  ['getValue', 'setValue', 'getIconSrc', 'getTimezone', 'setTimezone', 'getMinutesStep', 'setMinutesStep', 'getSecondsStep', 'setSecondsStep', 'getShowCurrentTimeButton', 'setShowCurrentTimeButton', 'getShowTimezone', 'setShowTimezone', 'getLocaleId'],
  { stereotype: 'control', since: '1.38.0' },
)
