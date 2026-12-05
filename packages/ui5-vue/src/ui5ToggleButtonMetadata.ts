import { ui5ButtonMetadata } from './ui5ButtonMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.ToggleButton metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5ToggleButtonMetadata = createMetadata(
  'sap.m.ToggleButton',
  'sap.m',
  ui5ButtonMetadata,
  {
    pressed: { name: 'pressed', type: 'boolean', defaultValue: false, group: 'Data' },
  },
  {},
  {},
  {
    press: { name: 'press', type: 'sap.m.ToggleButton.PressEvent' },
  },
  {},
  ['getAccessibilityInfo', '_getToolbarInteractive'],
  { stereotype: 'control', interfaces: ['sap.m.IToolbarInteractiveControl'] },
)
