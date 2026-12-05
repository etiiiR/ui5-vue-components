import { createMetadata } from './ui5InputBaseMetadata'
import { ui5NotificationListBaseMetadata } from './ui5NotificationListBaseMetadata'

export const ui5NotificationListGroupMetadata = createMetadata(
  'sap.m.NotificationListGroup',
  'sap.m',
  ui5NotificationListBaseMetadata,
  {
    collapsed: { name: 'collapsed', type: 'boolean', defaultValue: false, group: 'Behavior' },
    autoPriority: { name: 'autoPriority', type: 'boolean', defaultValue: true, group: 'Behavior' },
    showEmptyGroup: { name: 'showEmptyGroup', type: 'boolean', defaultValue: false, group: 'Behavior' },
    enableCollapseButtonWhenEmpty: { name: 'enableCollapseButtonWhenEmpty', type: 'boolean', defaultValue: false, group: 'Behavior' },
    showItemsCounter: { name: 'showItemsCounter', type: 'boolean', defaultValue: true, group: 'Behavior' },
    authorName: { name: 'authorName', type: 'string', defaultValue: '', group: 'Appearance', deprecatedSince: '1.73' },
    authorPicture: { name: 'authorPicture', type: 'sap.ui.core.URI', defaultValue: undefined, group: 'Appearance', deprecatedSince: '1.73' },
    datetime: { name: 'datetime', type: 'string', defaultValue: '', group: 'Appearance', deprecatedSince: '1.73' },
  },
  {
    items: { name: 'items', type: 'sap.m.NotificationListItem', multiple: true, singularName: 'item' },
    _collapseButton: { name: '_collapseButton', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
  },
  {},
  { onCollapse: { name: 'onCollapse', type: 'sap.m.NotificationListGroup.OnCollapseEvent', parameters: { collapsed: { name: 'collapsed', type: 'boolean' } } } },
  {},
  ['getVisibleItems'],
  { stereotype: 'control', defaultAggregationName: 'items', deprecatedSince: '1.153' },
)
