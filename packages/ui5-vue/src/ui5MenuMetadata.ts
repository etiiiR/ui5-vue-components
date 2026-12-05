import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.Menu metadata subset from the pinned OpenUI5 1.153 source. */
export const ui5MenuMetadata = createMetadata(
  'sap.m.Menu',
  'sap.m',
  ui5ControlMetadata,
  { title: { name: 'title', type: 'string', defaultValue: null, group: 'Misc' } },
  {
    items: { name: 'items', type: 'sap.m.IMenuItem', multiple: true, singularName: 'item', bindable: true },
    _menuWrapper: { name: '_menuWrapper', type: 'sap.m.MenuWrapper', multiple: false, visibility: 'hidden' },
    _popover: { name: '_popover', type: 'sap.m.ResponsivePopover', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    itemSelected: { name: 'itemSelected', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.IMenuItem' } } },
    closed: { name: 'closed', type: 'sap.ui.base.Event' },
    open: { name: 'open', type: 'sap.ui.base.Event', since: '1.146.0' },
    beforeClose: { name: 'beforeClose', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.IMenuItem' } } },
  },
  {},
  ['setTitle', 'openBy', 'close', 'isOpen', 'getDomRefId', 'openAsContextMenu', 'getSelectedItems'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IContextMenu'], defaultAggregationName: 'items' },
)
