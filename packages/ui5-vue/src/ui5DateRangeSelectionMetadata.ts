import { ui5DatePickerMetadata } from './ui5DatePickerMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

export const ui5DateRangeSelectionMetadata = createMetadata(
  'sap.m.DateRangeSelection',
  'sap.m',
  ui5DatePickerMetadata,
  {
    delimiter: { name: 'delimiter', type: 'string', defaultValue: '-', group: 'Misc' },
    secondDateValue: { name: 'secondDateValue', type: 'object', defaultValue: null, group: 'Data' },
    from: { name: 'from', type: 'object', defaultValue: null, group: 'Misc', deprecated: true, deprecatedSince: '1.22' },
    to: { name: 'to', type: 'object', defaultValue: null, group: 'Misc', deprecated: true, deprecatedSince: '1.22' },
  },
  {},
  {},
  {
    change: {
      name: 'change',
      parameters: {
        value: { name: 'value', type: 'string' },
        valid: { name: 'valid', type: 'boolean' },
        from: { name: 'from', type: 'object' },
        to: { name: 'to', type: 'object' },
      },
    },
  },
  {},
  ['getDelimiter', 'setDelimiter', 'getSecondDateValue', 'setSecondDateValue', 'getFrom', 'setFrom', 'getTo', 'setTo'],
  { stereotype: 'control' },
)
