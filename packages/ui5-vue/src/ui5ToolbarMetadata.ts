import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.Toolbar metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ToolbarMetadata = createMetadata(
  'sap.m.Toolbar',
  'sap.m',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    active: { name: 'active', type: 'boolean', defaultValue: false, group: 'Behavior' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Appearance' },
    design: { name: 'design', type: 'sap.m.ToolbarDesign', defaultValue: 'Auto', group: 'Appearance' },
    style: { name: 'style', type: 'sap.m.ToolbarStyle', defaultValue: 'Standard', group: 'Appearance' },
    ariaHasPopup: { name: 'ariaHasPopup', type: 'string', defaultValue: null, group: 'Accessibility' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' } },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  { press: { name: 'press', type: 'sap.ui.base.Event', parameters: { srcControl: { name: 'srcControl', type: 'sap.ui.core.Control' } } } },
  {},
  ['applyFocusInfo', 'getAccessibilityInfo', 'getActiveDesign', 'getFocusDomRef', 'getFocusInfo', 'getTitleControl', 'getTitleId', 'hasListeners', 'isDestroyStarted'],
  { stereotype: 'control', defaultAggregationName: 'content', interfaces: ['sap.ui.core.Toolbar', 'sap.m.IBar'] },
)
