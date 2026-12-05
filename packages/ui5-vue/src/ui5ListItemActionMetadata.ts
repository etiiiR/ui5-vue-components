import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemActionBaseMetadata } from './ui5ListItemActionBaseMetadata'

/** sap.m.ListItemAction metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ListItemActionMetadata = createMetadata(
  'sap.m.ListItemAction',
  'sap.m',
  ui5ListItemActionBaseMetadata,
  { type: { name: 'type', type: 'sap.m.ListItemActionType', defaultValue: 'Custom', group: 'Appearance' } },
  {},
  {},
  {},
  {},
  ['isEffective'],
  { stereotype: 'element' },
)
