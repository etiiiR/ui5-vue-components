import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.GroupHeaderListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5GroupHeaderListItemMetadata = createMetadata(
  'sap.m.GroupHeaderListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Data' },
    count: { name: 'count', type: 'string', defaultValue: null, group: 'Data' },
    upperCase: { name: 'upperCase', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.13.2', deprecatedSince: '1.40.10' },
    titleTextDirection: { name: 'titleTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
  },
  {},
  {},
  {},
  {},
  ['getContentAnnouncement', 'getMode', 'isGroupHeader', 'shouldClearLastValue', 'getTooltip', 'setTooltip', 'getTooltip_AsString', 'getTooltip_Text', 'destroyTooltip'],
  { stereotype: 'control', interfaces: ['sap.m.ITableItem'], defaultAggregationName: 'actions' },
)
