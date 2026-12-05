import { ui5FlexBoxMetadata } from './ui5FlexBoxMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

/** sap.m.VBox inherits the FlexBox API and changes the default direction to Column. */
export const ui5VBoxMetadata = createMetadata(
  'sap.m.VBox',
  'sap.m',
  ui5FlexBoxMetadata,
  { direction: { name: 'direction', type: 'sap.m.FlexDirection', defaultValue: 'Column', group: 'Appearance' } },
  {},
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
