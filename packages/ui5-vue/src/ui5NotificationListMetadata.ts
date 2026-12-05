import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListBaseMetadata } from './ui5ListBaseMetadata'

export const ui5NotificationListMetadata = createMetadata(
  'sap.m.NotificationList',
  'sap.m',
  ui5ListBaseMetadata,
  {},
  {},
  {},
  {},
  {},
  ['onItemFocusIn', 'onItemArrowUpDown', 'setNavigationItems'],
  { stereotype: 'control', defaultAggregationName: 'items', deprecatedSince: '1.153' },
)
