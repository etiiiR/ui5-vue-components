import { createMetadata } from './ui5InputBaseMetadata'
import { ui5TreeItemBaseMetadata } from './ui5TreeItemBaseMetadata'

/** Public sap.m.StandardTreeItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5StandardTreeItemMetadata = createMetadata(
  'sap.m.StandardTreeItem',
  'sap.m',
  ui5TreeItemBaseMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: '', group: 'Misc' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
  },
  {},
  {},
  {},
  {},
  ['getContentAnnouncement'],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
