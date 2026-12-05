import { createMetadata } from './ui5InputBaseMetadata'
import { ui5MenuButtonMetadata } from './ui5MenuButtonMetadata'

/** Public sap.m.OverflowToolbarMenuButton metadata from OpenUI5 1.153.0. */
export const ui5OverflowToolbarMenuButtonMetadata = createMetadata(
  'sap.m.OverflowToolbarMenuButton',
  'sap.m',
  ui5MenuButtonMetadata,
  {},
  {},
  {},
  {},
  {},
  ['getOverflowToolbarConfig'],
  { stereotype: 'control' },
)
