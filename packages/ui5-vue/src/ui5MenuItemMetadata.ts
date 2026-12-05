import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.MenuItem metadata from the pinned OpenUI5 source. */
export const ui5MenuItemMetadata = createMetadata(
  'sap.m.MenuItem',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Data' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Misc' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
    selected: { name: 'selected', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.127.0' },
    shortcutText: { name: 'shortcutText', type: 'string', defaultValue: '', group: 'Appearance' },
    startsSection: { name: 'startsSection', type: 'boolean', defaultValue: false, group: 'Behavior' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Misc' },
    key: { name: 'key', type: 'string', defaultValue: null, group: 'Data' },
    _expanded: { name: '_expanded', type: 'boolean', defaultValue: null, group: 'Misc', visibility: 'hidden' },
  },
  {
    items: { name: 'items', type: 'sap.m.IMenuItem', multiple: true, singularName: 'item', bindable: true },
    endContent: { name: 'endContent', type: 'sap.ui.core.Control', multiple: true, since: '1.131.0' },
    _icon: { name: '_icon', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' },
    _menuWrapper: { name: '_menuWrapper', type: 'sap.m.MenuWrapper', multiple: false, visibility: 'hidden' },
    _popover: { name: '_popover', type: 'sap.m.ResponsivePopover', multiple: false, visibility: 'hidden' },
  },
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy', since: '1.149' },
    _group: { name: '_group', type: 'sap.m.MenuItemGroup', multiple: false, visibility: 'hidden', group: 'Behavior', since: '1.127.0' },
  },
  { press: { name: 'press', type: 'sap.ui.base.Event' } },
  {},
  ['isInteractive', 'isFocusable', 'isCountable'],
  { stereotype: 'control', interfaces: ['sap.m.IMenuItem'], defaultAggregationName: 'items' },
)
