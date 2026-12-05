import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.TreeItemBase metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5TreeItemBaseMetadata = createMetadata(
  'sap.m.TreeItemBase',
  'sap.m',
  ui5ListItemBaseMetadata,
  {},
  {},
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
