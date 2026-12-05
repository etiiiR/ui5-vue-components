import { createMetadata } from './ui5InputBaseMetadata'
import { ui5SelectDialogBaseMetadata } from './ui5SelectDialogBaseMetadata'

/** Initial public API metadata for TableSelectDialog, following OpenUI5 1.153.0. */
export const ui5TableSelectDialogMetadata = createMetadata(
  'sap.m.TableSelectDialog',
  'sap.m',
  ui5SelectDialogBaseMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Appearance' },
    noDataText: { name: 'noDataText', type: 'string', defaultValue: null, group: 'Appearance' },
    multiSelect: { name: 'multiSelect', type: 'boolean', defaultValue: false, group: 'Dimension' },
    growing: { name: 'growing', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.56' },
    growingThreshold: { name: 'growingThreshold', type: 'int', defaultValue: null, group: 'Misc' },
    rememberSelections: { name: 'rememberSelections', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.18' },
    showClearButton: { name: 'showClearButton', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.58' },
    confirmButtonText: { name: 'confirmButtonText', type: 'string', defaultValue: null, group: 'Appearance', since: '1.68' },
    draggable: { name: 'draggable', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.71' },
    resizable: { name: 'resizable', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.71' },
    titleAlignment: { name: 'titleAlignment', type: 'sap.m.TitleAlignment', defaultValue: 'Auto', group: 'Misc', since: '1.72' },
    contentWidth: { name: 'contentWidth', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    contentHeight: { name: 'contentHeight', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    searchPlaceholder: { name: 'searchPlaceholder', type: 'string', defaultValue: null, group: 'Appearance' },
  },
  {
    items: { name: 'items', type: 'sap.m.ColumnListItem', multiple: true, singularName: 'item', bindable: true },
    columns: { name: 'columns', type: 'sap.m.Column', multiple: true, singularName: 'column', bindable: true },
  },
  {},
  {
    confirm: { name: 'confirm', type: 'sap.ui.base.Event', parameters: { selectedItem: { name: 'selectedItem', type: 'sap.m.ColumnListItem' }, selectedItems: { name: 'selectedItems', type: 'sap.m.ColumnListItem[]' }, selectedContexts: { name: 'selectedContexts', type: 'object[]' } } },
    cancel: { name: 'cancel', type: 'sap.ui.base.Event', parameters: {} },
    search: { name: 'search', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'string' }, itemsBinding: { name: 'itemsBinding', type: 'any' }, clearButtonPressed: { name: 'clearButtonPressed', type: 'boolean' } } },
    selectionChange: { name: 'selectionChange', type: 'sap.ui.base.Event', parameters: { listItem: { name: 'listItem', type: 'sap.m.ColumnListItem' }, listItems: { name: 'listItems', type: 'sap.m.ColumnListItem[]' }, selected: { name: 'selected', type: 'boolean' } } },
  },
  {},
  ['open', 'clearSelection'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
