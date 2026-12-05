import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.layout.HorizontalLayout metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5HorizontalLayoutMetadata = createMetadata(
  'sap.ui.layout.HorizontalLayout',
  'sap.ui.layout',
  ui5ControlMetadata,
  { allowWrapping: { name: 'allowWrapping', type: 'boolean', defaultValue: false, group: 'Misc' } },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' } },
  {},
  {},
  {},
  ['getAccessibilityInfo'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
