import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.BusyIndicator metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5BusyIndicatorMetadata = createMetadata(
  'sap.m.BusyIndicator',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Data' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    customIcon: { name: 'customIcon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Misc' },
    customIconRotationSpeed: { name: 'customIconRotationSpeed', type: 'int', defaultValue: 1000, group: 'Appearance' },
    customIconDensityAware: { name: 'customIconDensityAware', type: 'boolean', defaultValue: true },
    customIconWidth: { name: 'customIconWidth', type: 'sap.ui.core.CSSSize', defaultValue: '44px', group: 'Appearance' },
    customIconHeight: { name: 'customIconHeight', type: 'sap.ui.core.CSSSize', defaultValue: '44px', group: 'Appearance' },
    size: { name: 'size', type: 'sap.ui.core.CSSSize', defaultValue: '1rem', group: 'Misc' },
    design: { name: 'design', type: 'string', defaultValue: 'auto', group: 'Appearance', deprecatedSince: '1.32.1' },
  },
  {},
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.27.0' } },
  {},
  {},
  ['focus', 'getAccessibilityInfo', 'getFocusDomRef'],
  { stereotype: 'control' },
)
