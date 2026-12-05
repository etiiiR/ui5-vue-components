import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public aggregation and event metadata for sap.m.SelectionDetails (OpenUI5 1.153.0). */
export const ui5SelectionDetailsMetadata = createMetadata(
  'sap.m.SelectionDetails',
  'sap.m',
  ui5ControlMetadata,
  {},
  {
    items: { name: 'items', type: 'sap.m.SelectionDetailsItem', multiple: true, bindable: true },
    actions: { name: 'actions', type: 'sap.ui.core.Item', multiple: true },
    actionGroups: { name: 'actionGroups', type: 'sap.ui.core.Item', multiple: true },
    _popover: { name: '_popover', type: 'sap.m.ResponsivePopover', multiple: false, visibility: 'hidden' },
    _button: { name: '_button', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    beforeOpen: { name: 'beforeOpen', type: 'sap.ui.base.Event', parameters: {} },
    beforeClose: { name: 'beforeClose', type: 'sap.ui.base.Event', parameters: {} },
    navigate: { name: 'navigate', type: 'sap.ui.base.Event', parameters: { item: { name: 'item', type: 'sap.m.SelectionDetailsItem' }, direction: { name: 'direction', type: 'string' }, content: { name: 'content', type: 'sap.ui.core.Control' } } },
    actionPress: { name: 'actionPress', type: 'sap.ui.base.Event', parameters: { action: { name: 'action', type: 'sap.ui.core.Item' }, items: { name: 'items', type: 'sap.m.SelectionDetailsItem[]' }, level: { name: 'level', type: 'sap.m.SelectionDetailsActionLevel' } } },
    beforeUpdate: { name: 'beforeUpdate', type: 'sap.ui.base.Event', parameters: { items: { name: 'items', type: 'sap.m.SelectionDetailsItem[]' } } },
    afterUpdate: { name: 'afterUpdate', type: 'sap.ui.base.Event', parameters: { items: { name: 'items', type: 'sap.m.SelectionDetailsItem[]' } } },
  },
  {},
  ['isOpen', 'isEnabled', 'close', 'navTo', 'getWrapLabels', 'setWrapLabels', 'setPopoverModal', 'attachSelectionHandler', 'detachSelectionHandler', 'registerSelectionDetailsItemFactory'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
