import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.ProgressIndicator metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ProgressIndicatorMetadata = createMetadata(
  'sap.m.ProgressIndicator',
  'sap.m',
  ui5ControlMetadata,
  {
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior', deprecatedSince: '1.130' },
    state: { name: 'state', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Appearance' },
    displayValue: { name: 'displayValue', type: 'string', defaultValue: null, group: 'Appearance' },
    percentValue: { name: 'percentValue', type: 'float', defaultValue: 0, group: 'Data' },
    showValue: { name: 'showValue', type: 'boolean', defaultValue: true, group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension', since: '1.15.0' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
    displayOnly: { name: 'displayOnly', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.50' },
    displayAnimation: { name: 'displayAnimation', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.73' },
  },
  {},
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy', since: '1.69' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.69' },
  },
  {},
  {},
  ['getAccessibilityInfo', 'getFocusDomRef', 'focus'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent'] },
)
