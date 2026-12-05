import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5PagingButtonMetadata = createMetadata(
  'sap.m.PagingButton',
  'sap.m',
  ui5ControlMetadata,
  {
    count: { name: 'count', type: 'int', defaultValue: 1, group: 'Data' },
    position: { name: 'position', type: 'int', defaultValue: 1, group: 'Data' },
    nextButtonTooltip: { name: 'nextButtonTooltip', type: 'string', defaultValue: '', group: 'Appearance' },
    previousButtonTooltip: { name: 'previousButtonTooltip', type: 'string', defaultValue: '', group: 'Appearance' },
  },
  {
    previousButton: { name: 'previousButton', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
    nextButton: { name: 'nextButton', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
  },
  {},
  { positionChange: { name: 'positionChange', type: 'sap.m.PagingButton.PositionChangeEvent', parameters: { newPosition: { name: 'newPosition', type: 'int' }, oldPosition: { name: 'oldPosition', type: 'int' } } } },
  {},
  ['getAggregation'],
  { stereotype: 'control' },
)
