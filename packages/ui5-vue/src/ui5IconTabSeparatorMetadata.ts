import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

/** sap.m.IconTabSeparator metadata from the pinned OpenUI5 source. */
export const ui5IconTabSeparatorMetadata = createMetadata(
  'sap.m.IconTabSeparator',
  'sap.m',
  ui5ElementMetadata,
  {
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Misc' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Behavior' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  {},
  {},
  {},
  {},
  [],
  { stereotype: 'element', interfaces: ['sap.m.IconTab'] },
)
