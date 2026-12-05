import { createMetadata, ui5InputBaseMetadata } from './ui5InputBaseMetadata'

/** Abstract sap.m.DateTimeField metadata from OpenUI5 1.153.0. */
export const ui5DateTimeFieldMetadata = createMetadata(
  'sap.m.DateTimeField',
  'sap.m',
  ui5InputBaseMetadata,
  {
    displayFormat: { name: 'displayFormat', type: 'string', defaultValue: null, group: 'Appearance' },
    valueFormat: { name: 'valueFormat', type: 'string', defaultValue: null, group: 'Data' },
    dateValue: { name: 'dateValue', type: 'object', defaultValue: null, group: 'Data' },
    initialFocusedDateValue: { name: 'initialFocusedDateValue', type: 'object', defaultValue: null, group: 'Data', since: '1.54' },
  },
  {},
  {},
  {
    liveChange: { name: 'liveChange', type: 'sap.m.DateTimeField.LiveChangeEvent', since: '1.104', parameters: { value: { name: 'value', type: 'string' }, previousValue: { name: 'previousValue', type: 'string' } } },
  },
  {},
  ['getDisplayFormatType', 'getFormFormattedValue'],
  { stereotype: 'control', abstract: true },
)
