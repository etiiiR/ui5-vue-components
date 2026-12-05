import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.ScrollContainer metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ScrollContainerMetadata = createMetadata(
  'sap.m.ScrollContainer',
  'sap.m',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: 'auto', group: 'Dimension' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: 'auto', group: 'Dimension' },
    horizontal: { name: 'horizontal', type: 'boolean', defaultValue: true, group: 'Behavior' },
    vertical: { name: 'vertical', type: 'boolean', defaultValue: false, group: 'Behavior' },
    focusable: { name: 'focusable', type: 'boolean', defaultValue: false, group: 'Behavior' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' } },
  {},
  {},
  {},
  ['scrollTo', 'scrollToElement', 'hasListeners'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
