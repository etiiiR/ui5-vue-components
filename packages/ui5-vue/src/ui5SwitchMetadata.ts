import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5SwitchMetadata = createMetadata(
  'sap.m.Switch',
  'sap.m',
  ui5ControlMetadata,
  {
    state: { name: 'state', type: 'boolean', defaultValue: false, group: 'Misc' },
    customTextOn: { name: 'customTextOn', type: 'string', defaultValue: '', group: 'Misc' },
    customTextOff: { name: 'customTextOff', type: 'string', defaultValue: '', group: 'Misc' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Data' },
    name: { name: 'name', type: 'string', defaultValue: '', group: 'Misc' },
    type: { name: 'type', type: 'sap.m.SwitchType', defaultValue: 'Default', group: 'Appearance' },
    editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior' },
  },
  {},
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  { change: { name: 'change', type: 'sap.m.Switch.ChangeEvent', parameters: { state: { name: 'state', type: 'boolean' } } } },
  {},
  ['getAccessibilityInfo', 'getBindingInfo', 'getBindingPath', 'resetProperty'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.m.IOverflowToolbarContent', 'sap.m.IToolbarInteractiveControl'] },
)
