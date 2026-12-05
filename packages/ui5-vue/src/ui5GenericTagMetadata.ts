import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.GenericTag metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5GenericTagMetadata = createMetadata(
  'sap.m.GenericTag',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Misc' },
    status: { name: 'status', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Appearance' },
    design: { name: 'design', type: 'sap.m.GenericTagDesign', defaultValue: 'Full', group: 'Appearance' },
    valueState: { name: 'valueState', type: 'sap.m.GenericTagValueState', defaultValue: 'None', group: 'Appearance' },
  },
  {
    value: { name: 'value', type: 'sap.m.ObjectNumber', multiple: false },
    _statusIcon: { name: '_statusIcon', type: 'sap.ui.core.Icon', multiple: false, visibility: 'hidden' },
    _errorIcon: { name: '_errorIcon', type: 'sap.ui.core.Icon', multiple: false, visibility: 'hidden' },
  },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  { press: { name: 'press', type: 'sap.ui.base.Event', parameters: {} } },
  {},
  ['getAccessibilityInfo', 'hasListeners', 'isDestroyStarted'],
  {
    stereotype: 'control',
    defaultAggregationName: 'value',
    interfaces: [
      'sap.m.IOverflowToolbarContent',
      'sap.m.IToolbarInteractiveControl',
      'sap.m.IOverflowToolbarFlexibleContent',
    ],
  },
)
