import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.layout.VerticalLayout metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5VerticalLayoutMetadata = createMetadata(
  'sap.ui.layout.VerticalLayout',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' } },
  {},
  {},
  {},
  ['getAccessibilityInfo'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
