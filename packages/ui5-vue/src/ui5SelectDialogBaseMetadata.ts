import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Pinned OpenUI5 1.153.0 metadata for the abstract SelectDialogBase control. */
export const ui5SelectDialogBaseMetadata = createMetadata(
  'sap.m.SelectDialogBase',
  'sap.m',
  ui5ControlMetadata,
  {
    initialFocus: { name: 'initialFocus', type: 'sap.m.SelectDialogInitialFocus', defaultValue: 'List', group: 'Behavior', since: '1.117.0' },
  },
  {},
  {},
  {
    updateStarted: { name: 'updateStarted', type: 'sap.ui.base.Event', since: '1.93', parameters: { reason: { name: 'reason', type: 'string' }, actual: { name: 'actual', type: 'int' }, total: { name: 'total', type: 'int' } } },
    updateFinished: { name: 'updateFinished', type: 'sap.ui.base.Event', since: '1.93', parameters: { reason: { name: 'reason', type: 'string' }, actual: { name: 'actual', type: 'int' }, total: { name: 'total', type: 'int' } } },
    selectionChange: { name: 'selectionChange', type: 'sap.ui.base.Event', since: '1.93', parameters: { listItem: { name: 'listItem', type: 'sap.m.ListItemBase' }, listItems: { name: 'listItems', type: 'sap.m.ListItemBase[]' }, selected: { name: 'selected', type: 'boolean' }, selectAll: { name: 'selectAll', type: 'boolean' } } },
  },
  {},
  ['updateDialogAriaDescribedBy'],
  { stereotype: 'control', abstract: true },
)
