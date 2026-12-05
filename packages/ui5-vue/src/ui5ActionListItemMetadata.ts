import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.ActionListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ActionListItemMetadata = createMetadata(
  'sap.m.ActionListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  { text: { name: 'text', type: 'string', defaultValue: null, group: 'Misc' } },
  {},
  {},
  { press: { name: 'press', type: 'sap.m.ActionListItem.PressEvent' } },
  {},
  ['getContentAnnouncement', 'getMode'],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
