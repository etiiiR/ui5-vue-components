import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.layout.FixFlex metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5FixFlexMetadata = createMetadata(
  'sap.ui.layout.FixFlex',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    vertical: { name: 'vertical', type: 'boolean', defaultValue: true, group: 'Appearance' },
    fixFirst: { name: 'fixFirst', type: 'boolean', defaultValue: true, group: 'Misc' },
    fixContentSize: { name: 'fixContentSize', type: 'sap.ui.core.CSSSize', defaultValue: 'auto', group: 'Dimension' },
    minFlexSize: { name: 'minFlexSize', type: 'int', defaultValue: 0 },
  },
  {
    fixContent: { name: 'fixContent', type: 'sap.ui.core.Control', multiple: true, singularName: 'fixContent' },
    flexContent: { name: 'flexContent', type: 'sap.ui.core.Control', multiple: false },
  },
  {},
  {},
  {},
  ['getScrollDelegate'],
  { stereotype: 'control' },
)
