import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5ResponsiveFlowLayoutMetadata = createMetadata(
  'sap.ui.layout.ResponsiveFlowLayout',
  'sap.ui.layout',
  ui5ControlMetadata,
  { responsive: { name: 'responsive', type: 'boolean', defaultValue: true } },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true } },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true } },
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
