import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.HeaderContainer metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5HeaderContainerMetadata = createMetadata(
  'sap.m.HeaderContainer',
  'sap.m',
  ui5ControlMetadata,
  {
    scrollStep: { name: 'scrollStep', type: 'int', defaultValue: 300, group: 'Misc' },
    scrollStepByItem: { name: 'scrollStepByItem', type: 'int', defaultValue: 1, group: 'Misc' },
    scrollTime: { name: 'scrollTime', type: 'int', defaultValue: 500, group: 'Misc' },
    showOverflowItem: { name: 'showOverflowItem', type: 'boolean', defaultValue: true, group: 'Misc' },
    showDividers: { name: 'showDividers', type: 'boolean', defaultValue: true, group: 'Appearance' },
    orientation: { name: 'orientation', type: 'sap.ui.core.Orientation', defaultValue: 'Horizontal', group: 'Misc' },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Transparent', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', group: 'Dimension' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', group: 'Dimension' },
    gridLayout: { name: 'gridLayout', type: 'boolean', defaultValue: false, group: 'Misc' },
    snapToRow: { name: 'snapToRow', type: 'boolean', defaultValue: false, group: 'Misc' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' } },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.ID', multiple: true, singularName: 'ariaLabelledBy' } },
  { scroll: { name: 'scroll', type: 'sap.ui.base.Event', parameters: {} } },
  {},
  ['setOrientation', 'addContent', 'insertContent', 'removeContent', 'removeAllContent', 'destroyContent', 'addAriaLabelledBy', 'removeAriaLabelledBy', 'removeAllAriaLabelledBy'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
