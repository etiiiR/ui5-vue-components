import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.DisplayListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5DisplayListItemMetadata = createMetadata(
  'sap.m.DisplayListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    label: { name: 'label', type: 'string', defaultValue: null, group: 'Misc' },
    value: { name: 'value', type: 'string', defaultValue: null, group: 'Data', bindable: true },
    valueTextDirection: { name: 'valueTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
  },
  {},
  {},
  {},
  {},
  ['getContentAnnouncement'],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
