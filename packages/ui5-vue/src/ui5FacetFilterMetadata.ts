import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5FacetFilterMetadata = createMetadata(
  'sap.m.FacetFilter',
  'sap.m',
  ui5ControlMetadata,
  {
    showPersonalization: { name: 'showPersonalization', type: 'boolean', defaultValue: false, group: 'Appearance' },
    type: { name: 'type', type: 'sap.m.FacetFilterType', defaultValue: 'Simple', group: 'Appearance' },
    liveSearch: { name: 'liveSearch', type: 'boolean', defaultValue: true, group: 'Behavior' },
    showSummaryBar: { name: 'showSummaryBar', type: 'boolean', defaultValue: false, group: 'Behavior' },
    showReset: { name: 'showReset', type: 'boolean', defaultValue: true, group: 'Behavior' },
    showPopoverOKButton: { name: 'showPopoverOKButton', type: 'boolean', defaultValue: false, group: 'Appearance' },
  },
  { lists: { name: 'lists', type: 'sap.m.FacetFilterList[]', multiple: true } },
  {},
  { reset: { name: 'reset', parameters: {} }, confirm: { name: 'confirm', parameters: {} } },
  {},
  ['getType', 'setType', 'getLists', 'addList', 'insertList', 'removeList', 'removeAllLists', 'indexOfList', 'getShowReset', 'setShowReset', 'getLiveSearch', 'setLiveSearch', 'getShowSummaryBar', 'setShowSummaryBar', 'getShowPersonalization', 'setShowPersonalization', 'getShowPopoverOKButton', 'setShowPopoverOKButton', 'fireReset', 'fireConfirm'],
  { stereotype: 'control', defaultAggregationName: 'lists' },
)
