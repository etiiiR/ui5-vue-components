import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5MessagePopoverMetadata = createMetadata(
  'sap.m.MessagePopover',
  'sap.m',
  ui5ControlMetadata,
  {
    asyncDescriptionHandler: { name: 'asyncDescriptionHandler', type: 'function', defaultValue: null, group: 'Behavior' },
    asyncURLHandler: { name: 'asyncURLHandler', type: 'function', defaultValue: null, group: 'Behavior' },
    placement: { name: 'placement', type: 'sap.m.VerticalPlacementType', defaultValue: 'Vertical', group: 'Behavior' },
    initiallyExpanded: { name: 'initiallyExpanded', type: 'boolean', defaultValue: true, group: 'Behavior' },
    groupItems: { name: 'groupItems', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.73' },
  },
  {
    items: { name: 'items', type: 'sap.m.MessageItem', multiple: true, singularName: 'item', bindable: true },
    headerButton: { name: 'headerButton', type: 'sap.m.Button', multiple: false },
  },
  {},
  {
    afterOpen: { name: 'afterOpen', type: 'sap.ui.base.Event', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' } } },
    afterClose: { name: 'afterClose', type: 'sap.ui.base.Event', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' } } },
    beforeOpen: { name: 'beforeOpen', type: 'sap.ui.base.Event', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' } } },
    beforeClose: { name: 'beforeClose', type: 'sap.ui.base.Event', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' } } },
    itemSelect: { name: 'itemSelect', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.MessageItem' }, messageTypeFilter: { name: 'messageTypeFilter', type: 'sap.ui.core.message.MessageType' } } },
    listSelect: { name: 'listSelect', type: 'sap.ui.base.Event', parameters: { messageTypeFilter: { name: 'messageTypeFilter', type: 'sap.ui.core.message.MessageType' } } },
    longtextLoaded: { name: 'longtextLoaded', type: 'sap.ui.base.Event', parameters: {} },
    urlValidated: { name: 'urlValidated', type: 'sap.ui.base.Event', parameters: {} },
    activeTitlePress: { name: 'activeTitlePress', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.MessageItem' } } },
  },
  {},
  ['openBy', 'close', 'isOpen', 'toggle', 'navigateBack', 'getDomRef'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
