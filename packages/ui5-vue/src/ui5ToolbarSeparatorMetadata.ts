import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.ToolbarSeparator metadata from the pinned OpenUI5 source. */
export const ui5ToolbarSeparatorMetadata = createMetadata(
  'sap.m.ToolbarSeparator',
  'sap.m',
  ui5ControlMetadata,
  {},
  {},
  {},
  {},
  {},
  ['getOverflowToolbarConfig'],
  { stereotype: 'control', interfaces: ['sap.m.IOverflowToolbarContent'] },
)
