import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.ToolbarSpacer metadata from the pinned OpenUI5 source. */
export const ui5ToolbarSpacerMetadata = createMetadata(
  'sap.m.ToolbarSpacer',
  'sap.m',
  ui5ControlMetadata,
  { width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Appearance' } },
  {},
  {},
  {},
  {},
  ['setLayoutData'],
  { stereotype: 'control' },
)
