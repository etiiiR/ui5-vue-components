import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ToolbarMetadata } from './ui5ToolbarMetadata'

/** sap.m.OverflowToolbar metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5OverflowToolbarMetadata = createMetadata(
  'sap.m.OverflowToolbar',
  'sap.m',
  ui5ToolbarMetadata,
  { asyncMode: { name: 'asyncMode', type: 'boolean', defaultValue: false, group: 'Behavior' } },
  {
    _overflowButton: { name: '_overflowButton', type: 'sap.m.ToggleButton', multiple: false, visibility: 'hidden' },
    _popover: { name: '_popover', type: 'sap.m.Popover', multiple: false, visibility: 'hidden' },
  },
  {},
  {},
  {},
  ['_moveControlInSuitableCollection', '_removeContentFromControlsCollections', 'closeOverflow', 'getAsyncMode', 'setAsyncMode'],
  { stereotype: 'control', defaultAggregationName: 'content', interfaces: ['sap.ui.core.Toolbar', 'sap.m.IBar'] },
)
