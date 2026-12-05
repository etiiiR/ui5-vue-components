import { ui5GenericTileMetadata } from './ui5GenericTileMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

export const ui5ActionTileMetadata = createMetadata(
  'sap.m.ActionTile',
  'sap.m',
  ui5GenericTileMetadata,
  {
    enableDynamicHeight: { name: 'enableDynamicHeight', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.124' },
    enableIconFrame: { name: 'enableIconFrame', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.124' },
    priority: { name: 'priority', type: 'sap.m.Priority', defaultValue: 'None', group: 'Data', since: '1.124' },
    priorityText: { name: 'priorityText', type: 'string', defaultValue: null, group: 'Data', since: '1.124' },
    badgeIcon: { name: 'badgeIcon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance', since: '1.124' },
    badgeValueState: { name: 'badgeValueState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Appearance', since: '1.124' },
  },
  {},
  {},
  {},
  {},
  ['getEnableDynamicHeight', 'setEnableDynamicHeight', 'getEnableIconFrame', 'setEnableIconFrame', 'getPriority', 'setPriority', 'getPriorityText', 'setPriorityText', 'getBadgeIcon', 'setBadgeIcon', 'getBadgeValueState', 'setBadgeValueState', '_getIconFrame'],
  { stereotype: 'control' },
)
