import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.InputListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5InputListItemMetadata = createMetadata(
  'sap.m.InputListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    label: { name: 'label', type: 'string', defaultValue: null, group: 'Misc' },
    labelTextDirection: { name: 'labelTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.30.0' },
    contentSize: { name: 'contentSize', type: 'sap.m.InputListItemContentSize', defaultValue: 'L', group: 'Appearance', since: '1.130' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content', bindable: true } },
  {},
  {},
  {},
  ['getContentAnnouncement'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
