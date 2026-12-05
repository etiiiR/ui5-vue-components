import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.ColumnListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ColumnListItemMetadata = createMetadata(
  'sap.m.ColumnListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  { vAlign: { name: 'vAlign', type: 'sap.ui.core.VerticalAlign', defaultValue: 'Inherit', group: 'Appearance', since: '1.20' } },
  { cells: { name: 'cells', type: 'sap.ui.core.Control', multiple: true, singularName: 'cell', bindable: true } },
  {},
  {},
  {},
  ['getVAlign', 'setVAlign'],
  { stereotype: 'control', defaultAggregationName: 'cells', interfaces: ['sap.m.ITableItem'] },
)
