import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.CustomListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5CustomListItemMetadata = createMetadata(
  'sap.m.CustomListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    accDescription: { name: 'accDescription', type: 'string', defaultValue: null, group: 'Behavior', since: '1.84' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content', bindable: true } },
  {},
  {},
  {},
  ['getContentAnnouncement'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
