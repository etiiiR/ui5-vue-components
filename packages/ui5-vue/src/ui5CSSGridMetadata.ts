import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

const track = (name: string) => ({ name, type: 'sap.ui.layout.cssgrid.CSSGridTrack', defaultValue: '' })

/** Public sap.ui.layout.cssgrid.CSSGrid metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5CSSGridMetadata = createMetadata(
  'sap.ui.layout.cssgrid.CSSGrid',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%' },
    gridTemplateColumns: track('gridTemplateColumns'),
    gridTemplateRows: track('gridTemplateRows'),
    gridRowGap: { name: 'gridRowGap', type: 'sap.ui.core.CSSSize', defaultValue: '' },
    gridColumnGap: { name: 'gridColumnGap', type: 'sap.ui.core.CSSSize', defaultValue: '' },
    gridGap: { name: 'gridGap', type: 'sap.ui.core.CSSGapShortHand', defaultValue: '' },
    gridAutoRows: track('gridAutoRows'),
    gridAutoColumns: track('gridAutoColumns'),
    gridAutoFlow: { name: 'gridAutoFlow', type: 'sap.ui.layout.cssgrid.CSSGridAutoFlow', defaultValue: 'Row' },
  },
  {
    customLayout: { name: 'customLayout', type: 'sap.ui.layout.cssgrid.GridLayoutBase', multiple: false },
    items: { name: 'items', type: 'sap.ui.core.Control', multiple: true, singularName: 'item' },
  },
  {},
  {},
  {},
  ['getGridDomRefs', 'getGridLayoutConfiguration'],
  { stereotype: 'control', defaultAggregationName: 'items', interfaces: ['sap.ui.layout.cssgrid.IGridConfigurable'] },
)
