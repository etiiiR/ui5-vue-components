import { ui5ComboBoxBaseMetadata } from './ui5ComboBoxBase'
import { createMetadata } from './ui5InputBaseMetadata'

export const ui5MultiComboBoxMetadata = createMetadata(
  'sap.m.MultiComboBox',
  'sap.m',
  ui5ComboBoxBaseMetadata,
  {
    selectedKeys: { name: 'selectedKeys', type: 'string[]', defaultValue: [], group: 'Data' },
    hasSelection: { name: 'hasSelection', type: 'boolean', defaultValue: false, visibility: 'hidden' },
    showSelectAll: { name: 'showSelectAll', type: 'boolean', defaultValue: false, group: 'Behavior' },
  },
  { tokenizer: { name: 'tokenizer', type: 'sap.m.Tokenizer', multiple: false, visibility: 'hidden' } },
  { selectedItems: { name: 'selectedItems', type: 'sap.ui.core.Item', multiple: true, singularName: 'selectedItem' } },
  {
    selectionChange: { name: 'selectionChange', parameters: { changedItem: { name: 'changedItem', type: 'sap.ui.core.Item' }, changedItems: { name: 'changedItems', type: 'sap.ui.core.Item[]' }, selected: { name: 'selected', type: 'boolean' }, selectAll: { name: 'selectAll', type: 'boolean' } } },
    selectionFinish: { name: 'selectionFinish', parameters: { selectedItems: { name: 'selectedItems', type: 'sap.ui.core.Item[]' } } },
  },
  {},
  ['getSelectedKeys', 'setSelectedKeys', 'addSelectedKeys', 'removeSelectedKeys', 'getSelectedItems', 'setSelectedItems', 'addSelectedItem', 'removeSelectedItem', 'removeAllSelectedItems', 'isItemSelected', 'getWidth', 'destroyItems', 'getItemByKey', 'getItems', 'isOpen', 'open', 'close'],
  { stereotype: 'control' },
)
