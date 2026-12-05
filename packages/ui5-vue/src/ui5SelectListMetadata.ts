import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5SelectListMetadata = createMetadata(
  'sap.m.SelectList',
  'sap.m',
  ui5ControlMetadata,
  {
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: 'auto', group: 'Dimension' },
    maxWidth: { name: 'maxWidth', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    selectedKey: { name: 'selectedKey', type: 'string', defaultValue: '', group: 'Data' },
    selectedItemId: { name: 'selectedItemId', type: 'string', defaultValue: '', group: 'Data' },
    showSecondaryValues: { name: 'showSecondaryValues', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.32.3' },
    keyboardNavigationMode: { name: 'keyboardNavigationMode', type: 'sap.m.SelectListKeyboardNavigationMode', defaultValue: 'Delimited', group: 'Behavior', since: '1.38' },
    hideDisabledItems: { name: 'hideDisabledItems', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.92' },
  },
  { items: { name: 'items', type: 'sap.ui.core.Item', multiple: true, singularName: 'item', bindable: true } },
  {
    selectedItem: { name: 'selectedItem', type: 'sap.ui.core.Item', multiple: false },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.27.0' },
  },
  {
    selectionChange: { name: 'selectionChange', parameters: { selectedItem: { name: 'selectedItem', type: 'sap.ui.core.Item' } } },
    itemPress: { name: 'itemPress', parameters: { item: { name: 'item', type: 'sap.ui.core.Item' } } },
  },
  {},
  ['getItems', 'addItem', 'insertItem', 'removeItem', 'removeAllItems', 'getSelectedItem', 'setSelectedItem', 'setSelectedKey', 'getItemByKey', 'getItemByText', 'focus'],
  { stereotype: 'control', interfaces: [], defaultAggregationName: 'items' },
)
