import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemActionBaseMetadata } from './ui5ListItemActionBaseMetadata'

/** sap.m.FeedListItemAction metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5FeedListItemActionMetadata = createMetadata(
  'sap.m.FeedListItemAction',
  'sap.m',
  ui5ListItemActionBaseMetadata,
  {
    key: { name: 'key', type: 'string', defaultValue: '', group: 'Misc' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  {},
  {},
  { press: { name: 'press', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.FeedListItem' } } } },
  {},
  [],
  { stereotype: 'element', since: '1.52.0' },
)
