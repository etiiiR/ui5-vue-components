import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.layout.Grid metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5GridMetadata = createMetadata(
  'sap.ui.layout.Grid',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    vSpacing: { name: 'vSpacing', type: 'float', defaultValue: 1, group: 'Dimension' },
    hSpacing: { name: 'hSpacing', type: 'float', defaultValue: 1, group: 'Dimension' },
    position: { name: 'position', type: 'sap.ui.layout.GridPosition', defaultValue: 'Left', group: 'Dimension' },
    defaultSpan: { name: 'defaultSpan', type: 'sap.ui.layout.GridSpan', defaultValue: 'XL3 L3 M6 S12', group: 'Behavior' },
    defaultIndent: { name: 'defaultIndent', type: 'sap.ui.layout.GridIndent', defaultValue: 'XL0 L0 M0 S0', group: 'Behavior' },
    containerQuery: { name: 'containerQuery', type: 'boolean', defaultValue: false, group: 'Behavior' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' } },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  {},
  {},
  ['getAccessibilityInfo'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
