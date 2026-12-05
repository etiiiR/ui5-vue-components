import { ui5ButtonMetadata } from './ui5ButtonMetadata'
import { createMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.OverflowToolbarButton metadata from OpenUI5 1.153.0. */
export const ui5OverflowToolbarButtonMetadata = createMetadata(
  'sap.m.OverflowToolbarButton',
  'sap.m',
  ui5ButtonMetadata,
  {},
  {},
  {},
  {},
  {},
  ['getOverflowToolbarConfig'],
  { stereotype: 'control', interfaces: ['sap.f.IShellBar', 'sap.m.IOverflowToolbarContent', 'sap.m.IToolbarInteractiveControl'] },
)
