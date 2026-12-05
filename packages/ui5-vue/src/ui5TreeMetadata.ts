import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListBaseMetadata } from './ui5ListBaseMetadata'

export const ui5TreeMetadata = createMetadata(
  'sap.m.Tree',
  'sap.m',
  ui5ListBaseMetadata,
  {},
  {},
  {},
  { toggleOpenState: { name: 'toggleOpenState', parameters: { itemIndex: { name: 'itemIndex', type: 'int' }, itemContext: { name: 'itemContext', type: 'object' }, expanded: { name: 'expanded', type: 'boolean' } } } },
  {},
  ['expandToLevel', 'getDeepestLevel', 'collapseAll', 'expand', 'collapse', 'getAccessibilityType', 'getAccessbilityPosition'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
