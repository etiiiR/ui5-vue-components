import { createMetadata } from './ui5InputBaseMetadata'
import { ui5NotificationListBaseMetadata } from './ui5NotificationListBaseMetadata'

/** sap.m.NotificationListItem metadata from OpenUI5 1.153.0. */
export const ui5NotificationListItemMetadata = createMetadata(
  'sap.m.NotificationListItem',
  'sap.m',
  ui5NotificationListBaseMetadata,
  {
    description: { name: 'description', type: 'string', defaultValue: '', group: 'Data' },
    authorInitials: { name: 'authorInitials', type: 'string', defaultValue: null, group: 'Appearance' },
    truncate: { name: 'truncate', type: 'boolean', defaultValue: true, group: 'Appearance' },
    hideShowMoreButton: { name: 'hideShowMoreButton', type: 'boolean', defaultValue: false, group: 'Appearance' },
    authorAvatarColor: { name: 'authorAvatarColor', type: 'sap.m.AvatarColor', defaultValue: 'Accent6', group: 'Appearance' },
  },
  {
    processingMessage: { name: 'processingMessage', type: 'sap.m.MessageStrip', multiple: false, singularName: 'processingMessage' },
    _showMoreButton: { name: '_showMoreButton', type: 'sap.m.Link', multiple: false, visibility: 'hidden' },
  },
  {},
  {},
  {},
  ['getAccessibilityInfo'],
  { stereotype: 'control', defaultAggregationName: 'buttons', deprecatedSince: '1.153' },
)
