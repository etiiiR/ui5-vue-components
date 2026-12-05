import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListMetadata } from './ui5ListMetadata'

export const ui5FacetFilterListMetadata = createMetadata(
  'sap.m.FacetFilterList',
  'sap.m',
  ui5ListMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Appearance' },
    wordWrap: { name: 'wordWrap', type: 'boolean', defaultValue: false, group: 'Appearance' },
    multiSelect: { name: 'multiSelect', type: 'boolean', defaultValue: true, group: 'Behavior', deprecated: true },
    active: { name: 'active', type: 'boolean', defaultValue: true, group: 'Behavior' },
    enableCaseInsensitiveSearch: { name: 'enableCaseInsensitiveSearch', type: 'boolean', defaultValue: false, group: 'Behavior' },
    allCount: { name: 'allCount', type: 'int', defaultValue: null, group: 'Appearance' },
    sequence: { name: 'sequence', type: 'int', defaultValue: -1, group: 'Behavior' },
    key: { name: 'key', type: 'string', defaultValue: null, group: 'Identification' },
    showRemoveFacetIcon: { name: 'showRemoveFacetIcon', type: 'boolean', defaultValue: true, group: 'Misc' },
    retainListSequence: { name: 'retainListSequence', type: 'boolean', defaultValue: false, group: 'Misc' },
    dataType: { name: 'dataType', type: 'sap.m.FacetFilterListDataType', defaultValue: 'String', group: 'Misc' },
  },
  {},
  {},
  {
    listOpen: { name: 'listOpen', parameters: {}, allowPreventDefault: true },
    listClose: { name: 'listClose', parameters: { selectedItems: { type: 'sap.m.FacetFilterItem[]' }, allSelected: { type: 'boolean' }, selectedKeys: { type: 'object' } } },
    search: { name: 'search', parameters: { term: { type: 'string' } }, allowPreventDefault: true },
  },
  {},
  ['getTitle', 'setTitle', 'getWordWrap', 'setWordWrap', 'getMultiSelect', 'setMultiSelect', 'getActive', 'setActive', 'getEnableCaseInsensitiveSearch', 'setEnableCaseInsensitiveSearch', 'getAllCount', 'setAllCount', 'getSequence', 'setSequence', 'getKey', 'setKey', 'getShowRemoveFacetIcon', 'setShowRemoveFacetIcon', 'getRetainListSequence', 'setRetainListSequence', 'getDataType', 'setDataType', 'fireListOpen', 'fireListClose', 'fireSearch'],
  { stereotype: 'control', interfaces: [], defaultAggregationName: 'items' },
)
