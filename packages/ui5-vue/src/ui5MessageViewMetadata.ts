import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5MessageViewMetadata = createMetadata(
  'sap.m.MessageView',
  'sap.m',
  ui5ControlMetadata,
  {
    asyncDescriptionHandler: { name: 'asyncDescriptionHandler', type: 'function', defaultValue: null, group: 'Behavior' },
    asyncURLHandler: { name: 'asyncURLHandler', type: 'function', defaultValue: null, group: 'Behavior' },
    groupItems: { name: 'groupItems', type: 'boolean', defaultValue: false, group: 'Behavior' },
    showDetailsPageHeader: { name: 'showDetailsPageHeader', type: 'boolean', defaultValue: true, group: 'Behavior' },
  },
  {
    items: { name: 'items', type: 'sap.m.MessageItem', multiple: true, singularName: 'item' },
    headerButton: { name: 'headerButton', type: 'sap.m.Button', multiple: false },
    _navContainer: { name: '_navContainer', type: 'sap.m.NavContainer', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    afterOpen: { name: 'afterOpen', type: 'sap.ui.base.Event', deprecated: true, parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' } } },
    itemSelect: { name: 'itemSelect', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.MessageItem' }, messageTypeFilter: { name: 'messageTypeFilter', type: 'module:sap/ui/core/message/MessageType' } } },
    listSelect: { name: 'listSelect', type: 'sap.ui.base.Event', parameters: { messageTypeFilter: { name: 'messageTypeFilter', type: 'module:sap/ui/core/message/MessageType' } } },
    longtextLoaded: { name: 'longtextLoaded', type: 'sap.ui.base.Event', parameters: {} },
    urlValidated: { name: 'urlValidated', type: 'sap.ui.base.Event', parameters: {} },
    activeTitlePress: { name: 'activeTitlePress', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.MessageItem' } } },
    onClose: { name: 'onClose', type: 'sap.ui.base.Event', parameters: {} },
  },
  {},
  ['getItems', 'setItems', 'indexOfItem', 'addItem', 'insertItem', 'removeItem', 'removeAllItems', 'destroyItems', 'getHeaderButton', 'setHeaderButton', 'destroyHeaderButton', 'getGroupItems', 'setGroupItems', 'getShowDetailsPageHeader', 'setShowDetailsPageHeader', 'getAsyncDescriptionHandler', 'setAsyncDescriptionHandler', 'getAsyncURLHandler', 'setAsyncURLHandler', 'getSelectedItem', 'navigateBack', 'setMessageTypeFilter', 'getMessageTypeFilter', 'fireItemSelect', 'fireListSelect', 'fireActiveTitlePress', 'fireLongtextLoaded', 'fireUrlValidated', 'fireOnClose', 'attachEvent', 'attachEventOnce', 'detachEvent', 'fireEvent', 'fireAfterOpen'],
  { stereotype: 'control', interfaces: [], defaultAggregationName: 'items' },
)
