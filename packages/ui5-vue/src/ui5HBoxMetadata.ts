import { ui5FlexBoxMetadata } from './ui5FlexBoxMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

/** sap.m.HBox metadata as exposed by the pinned OpenUI5 source. */
export const ui5HBoxMetadata = createMetadata(
  'sap.m.HBox',
  'sap.m',
  ui5FlexBoxMetadata,
  { direction: { name: 'direction', type: 'sap.m.FlexDirection', defaultValue: 'Row', group: 'Appearance' } },
  {},
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
