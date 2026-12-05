import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

/** Public sap.m.StandardListItem metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5StandardListItemMetadata = createMetadata(
  'sap.m.StandardListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Misc' },
    description: { name: 'description', type: 'string', defaultValue: null, group: 'Misc' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    iconInset: { name: 'iconInset', type: 'boolean', defaultValue: true, group: 'Appearance' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Misc' },
    activeIcon: { name: 'activeIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    info: { name: 'info', type: 'string', defaultValue: null, group: 'Misc' },
    infoState: { name: 'infoState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Misc' },
    infoIcon: { name: 'infoIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc', since: '1.150' },
    adaptTitleSize: { name: 'adaptTitleSize', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.16.3' },
    titleTextDirection: { name: 'titleTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
    infoTextDirection: { name: 'infoTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
    wrapping: { name: 'wrapping', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.67' },
    infoStateInverted: { name: 'infoStateInverted', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.74' },
    wrapCharLimit: { name: 'wrapCharLimit', type: 'int', defaultValue: 0, group: 'Behavior', since: '1.94' },
  },
  {
    avatar: { name: 'avatar', type: 'sap.m.Avatar', multiple: false, since: '1.98' },
    _infoStatus: { name: '_infoStatus', type: 'sap.m.ObjectStatus', multiple: false, visibility: 'hidden' },
  },
  {},
  {},
  {},
  ['getContentAnnouncement'],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
