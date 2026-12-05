import { createMetadata } from './ui5InputBaseMetadata'
import { ui5TreeItemBaseMetadata } from './ui5TreeItemBaseMetadata'

/** Public sap.m.CustomTreeItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5CustomTreeItemMetadata = createMetadata(
  'sap.m.CustomTreeItem',
  'sap.m',
  ui5TreeItemBaseMetadata,
  {},
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content', bindable: true } },
  {},
  {},
  {},
  ['getContentAnnouncement'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
