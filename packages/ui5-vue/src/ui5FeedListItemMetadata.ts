import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.FeedListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5FeedListItemMetadata = createMetadata(
  'sap.m.FeedListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Data' },
    iconDisplayShape: { name: 'iconDisplayShape', type: 'sap.m.AvatarShape', defaultValue: 'Circle', group: 'Appearance', since: '1.88' },
    iconInitials: { name: 'iconInitials', type: 'string', defaultValue: '', group: 'Data', since: '1.88' },
    iconSize: { name: 'iconSize', type: 'sap.m.AvatarSize', defaultValue: 'S', group: 'Appearance', since: '1.88' },
    activeIcon: { name: 'activeIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Data' },
    sender: { name: 'sender', type: 'string', defaultValue: null, group: 'Data' },
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Data' },
    moreLabel: { name: 'moreLabel', type: 'string', defaultValue: null, group: 'Data' },
    lessLabel: { name: 'lessLabel', type: 'string', defaultValue: null, group: 'Data' },
    info: { name: 'info', type: 'string', defaultValue: null, group: 'Data' },
    timestamp: { name: 'timestamp', type: 'string', defaultValue: null, group: 'Data' },
    senderActive: { name: 'senderActive', type: 'boolean', defaultValue: true, group: 'Behavior' },
    iconActive: { name: 'iconActive', type: 'boolean', defaultValue: true, group: 'Behavior' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Appearance', deprecatedSince: '1.88' },
    showIcon: { name: 'showIcon', type: 'boolean', defaultValue: true, group: 'Appearance' },
    convertLinksToAnchorTags: { name: 'convertLinksToAnchorTags', type: 'sap.m.LinkConversion', defaultValue: 'None', group: 'Behavior' },
    convertedLinksDefaultTarget: { name: 'convertedLinksDefaultTarget', type: 'string', defaultValue: '_blank', group: 'Behavior' },
    maxCharacters: { name: 'maxCharacters', type: 'int', defaultValue: null, group: 'Appearance' },
    disableStyleAttribute: { name: 'disableStyleAttribute', type: 'boolean', defaultValue: false, group: 'Behavior' },
  },
  { actions: { name: 'actions', type: 'sap.m.FeedListItemAction', multiple: true, since: '1.137' } },
  {},
  {
    senderPress: { name: 'senderPress', type: 'sap.m.FeedListItem.SenderPressEvent', parameters: { domRef: { name: 'domRef', type: 'string', deprecatedSince: '1.28.36' }, getDomRef: { name: 'getDomRef', type: 'function' } } },
    iconPress: { name: 'iconPress', type: 'sap.m.FeedListItem.IconPressEvent', parameters: { domRef: { name: 'domRef', type: 'string', deprecatedSince: '1.28.36' }, getDomRef: { name: 'getDomRef', type: 'function' } } },
  },
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
