import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.SegmentedButton metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5SegmentedButtonMetadata = createMetadata(
  'sap.m.SegmentedButton',
  'sap.m',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Misc' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    selectedKey: { name: 'selectedKey', type: 'string', defaultValue: '', group: 'Data', bindable: true },
    contentMode: { name: 'contentMode', type: 'sap.m.SegmentedButtonContentMode', defaultValue: 'EqualSized', group: 'Appearance' },
  },
  {
    buttons: { name: 'buttons', type: 'sap.m.Button', multiple: true, singularName: 'button', deprecatedSince: '1.28' },
    items: { name: 'items', type: 'sap.m.SegmentedButtonItem', multiple: true, singularName: 'item', bindable: true },
  },
  {
    selectedButton: { name: 'selectedButton', type: 'sap.m.Button', multiple: false, deprecatedSince: '1.52' },
    selectedItem: { name: 'selectedItem', type: 'sap.m.SegmentedButtonItem', multiple: false },
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  {
    select: { name: 'select', type: 'sap.m.SegmentedButton.SelectEvent', parameters: { button: { name: 'button', type: 'sap.m.Button' }, id: { name: 'id', type: 'string' }, key: { name: 'key', type: 'string' } }, deprecatedSince: '1.52' },
    selectionChange: { name: 'selectionChange', type: 'sap.m.SegmentedButton.SelectionChangeEvent', parameters: { item: { name: 'item', type: 'sap.m.SegmentedButtonItem' }, previousItem: { name: 'previousItem', type: 'sap.m.SegmentedButtonItem' }, selectedKey: { name: 'selectedKey', type: 'string' }, previousKey: { name: 'previousKey', type: 'string' } } },
  },
  {},
  ['createButton'],
  { stereotype: 'control', defaultAggregationName: 'buttons', interfaces: ['sap.ui.core.IFormContent', 'sap.m.IOverflowToolbarContent', 'sap.m.IToolbarInteractiveControl'] },
)
