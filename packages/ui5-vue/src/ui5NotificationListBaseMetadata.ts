import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Abstract sap.m.NotificationListBase metadata from OpenUI5 1.153.0. */
export const ui5NotificationListBaseMetadata = createMetadata(
  'sap.m.NotificationListBase',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    priority: { name: 'priority', type: 'sap.ui.core.Priority', defaultValue: 'None', group: 'Appearance' },
    title: { name: 'title', type: 'string', defaultValue: '', group: 'Data' },
    datetime: { name: 'datetime', type: 'string', defaultValue: '', group: 'Appearance', deprecatedSince: '1.123' },
    showButtons: { name: 'showButtons', type: 'boolean', defaultValue: true, group: 'Behavior' },
    showCloseButton: { name: 'showCloseButton', type: 'boolean', defaultValue: true, group: 'Behavior' },
    authorName: { name: 'authorName', type: 'string', defaultValue: '', group: 'Appearance', deprecatedSince: '1.123' },
    authorPicture: { name: 'authorPicture', type: 'sap.ui.core.URI', defaultValue: undefined, group: 'Appearance', deprecatedSince: '1.123' },
  },
  {
    buttons: { name: 'buttons', type: 'sap.m.Button', multiple: true },
    _closeButton: { name: '_closeButton', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
    _overflowToolbar: { name: '_overflowToolbar', type: 'sap.m.OverflowToolbar', multiple: false, visibility: 'hidden' },
    _priorityIcon: { name: '_priorityIcon', type: 'sap.ui.core.Icon', multiple: false, visibility: 'hidden' },
  },
  {},
  { close: { name: 'close', type: 'sap.m.NotificationListBase.CloseEvent' } },
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'buttons', abstract: true, deprecatedSince: '1.153' },
)
