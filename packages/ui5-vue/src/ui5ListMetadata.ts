import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListBaseMetadata } from './ui5ListBaseMetadata'

export const ui5ListMetadata = createMetadata(
  'sap.m.List',
  'sap.m',
  ui5ListBaseMetadata,
  { backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Solid', group: 'Appearance', since: '1.14' } },
  {},
  {},
  {},
  {},
  ['getAriaRole', 'applyAriaRole', 'getBackgroundDesign', 'setBackgroundDesign', 'setSkipGroupHeaderFocus', 'getSkipGroupHeaderFocus'],
  { stereotype: 'control', interfaces: [], defaultAggregationName: 'items' },
)
