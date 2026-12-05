import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

/** sap.m.ListItemActionBase metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ListItemActionBaseMetadata = createMetadata(
  'sap.m.ListItemActionBase',
  'sap.m',
  ui5ElementMetadata,
  {
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance' },
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Appearance' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  {},
  {},
  {},
  {},
  [],
  { stereotype: 'element', abstract: true },
)
