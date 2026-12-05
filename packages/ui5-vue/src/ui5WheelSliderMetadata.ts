import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.WheelSlider metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5WheelSliderMetadata = createMetadata(
  'sap.m.WheelSlider',
  'sap.m',
  ui5ControlMetadata,
  {
    selectedKey: { name: 'selectedKey', type: 'string', defaultValue: null },
    isCyclic: { name: 'isCyclic', type: 'boolean', defaultValue: true },
    label: { name: 'label', type: 'string', defaultValue: null },
    isExpanded: { name: 'isExpanded', type: 'boolean', defaultValue: false },
  },
  {
    items: { name: 'items', type: 'sap.ui.core.Item', multiple: true, singularName: 'item' },
    _arrowUp: { name: '_arrowUp', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
    _arrowDown: { name: '_arrowDown', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    expanded: { name: 'expanded', type: 'sap.ui.base.Event' },
    collapsed: { name: 'collapsed', type: 'sap.ui.base.Event' },
    selectedKeyChange: { name: 'selectedKeyChange', type: 'sap.ui.base.Event', parameters: { newKey: { name: 'newKey', type: 'string' } } },
  },
  {},
  ['getItems', 'addItem', 'insertItem', 'removeItem', 'removeAllItems', 'destroyItems', 'indexOfItem', 'getSelectedItemIndex'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
