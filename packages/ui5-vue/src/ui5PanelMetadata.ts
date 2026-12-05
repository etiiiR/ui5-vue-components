import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.Panel metadata based on the pinned OpenUI5 API. */
export const ui5PanelMetadata = createMetadata(
  'sap.m.Panel',
  'sap.m',
  ui5ControlMetadata,
  {
    headerText: { name: 'headerText', type: 'string', defaultValue: '', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: 'auto', group: 'Dimension' },
    expandable: { name: 'expandable', type: 'boolean', defaultValue: false, group: 'Behavior' },
    expanded: { name: 'expanded', type: 'boolean', defaultValue: false, group: 'Behavior' },
    expandAnimation: { name: 'expandAnimation', type: 'boolean', defaultValue: true, group: 'Behavior' },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Translucent', group: 'Appearance' },
    accessibleRole: { name: 'accessibleRole', type: 'sap.m.PanelAccessibleRole', defaultValue: 'Form', group: 'Accessibility' },
    stickyHeader: { name: 'stickyHeader', type: 'boolean', defaultValue: false, group: 'Appearance' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' }, headerToolbar: { name: 'headerToolbar', type: 'sap.m.Toolbar', multiple: false }, infoToolbar: { name: 'infoToolbar', type: 'sap.m.Toolbar', multiple: false } },
  {},
  { expand: { name: 'expand', type: 'sap.ui.base.Event', parameters: { expand: { name: 'expand', type: 'boolean' }, triggeredByInteraction: { name: 'triggeredByInteraction', type: 'boolean' } } } },
  {},
  ['getContent'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
