import { createMetadata } from './ui5InputBaseMetadata'
import { ui5SelectDialogBaseMetadata } from './ui5SelectDialogBaseMetadata'

/** Public sap.m.SelectDialog metadata based on OpenUI5 1.153.0. */
export const ui5SelectDialogMetadata = createMetadata(
  'sap.m.SelectDialog',
  'sap.m',
  ui5SelectDialogBaseMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Appearance' },
    noDataText: { name: 'noDataText', type: 'string', defaultValue: null, group: 'Appearance' },
    multiSelect: { name: 'multiSelect', type: 'boolean', defaultValue: false, group: 'Dimension' },
    growingThreshold: { name: 'growingThreshold', type: 'int', defaultValue: null, group: 'Misc' },
    growing: { name: 'growing', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.56' },
    contentWidth: { name: 'contentWidth', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension', since: '1.18' },
    rememberSelections: { name: 'rememberSelections', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.18' },
    contentHeight: { name: 'contentHeight', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    showClearButton: { name: 'showClearButton', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.58' },
    confirmButtonText: { name: 'confirmButtonText', type: 'string', defaultValue: null, group: 'Appearance', since: '1.68' },
    draggable: { name: 'draggable', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.70' },
    resizable: { name: 'resizable', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.70' },
    titleAlignment: { name: 'titleAlignment', type: 'sap.m.TitleAlignment', defaultValue: 'Auto', group: 'Misc', since: '1.72' },
    searchPlaceholder: { name: 'searchPlaceholder', type: 'string', defaultValue: null, group: 'Appearance', since: '1.110' },
  },
  {
    items: { name: 'items', type: 'sap.m.ListItemBase', multiple: true, singularName: 'item', bindable: true },
    _dialog: { name: '_dialog', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    confirm: { name: 'confirm', type: 'sap.ui.base.Event', parameters: { selectedItem: { name: 'selectedItem', type: 'sap.m.StandardListItem' }, selectedItems: { name: 'selectedItems', type: 'sap.m.StandardListItem[]' }, selectedContexts: { name: 'selectedContexts', type: 'object[]' } } },
    search: { name: 'search', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'string' }, itemsBinding: { name: 'itemsBinding', type: 'any' }, clearButtonPressed: { name: 'clearButtonPressed', type: 'boolean' } } },
    liveChange: { name: 'liveChange', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'string' }, itemsBinding: { name: 'itemsBinding', type: 'any' } } },
    cancel: { name: 'cancel', type: 'sap.ui.base.Event', parameters: {} },
  },
  {},
  ['open', 'clearSelection', 'getNoDataText', 'getSearchPlaceholder', 'getContentWidth', 'getContentHeight'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
