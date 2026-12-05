import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.layout.BlockLayout, BlockLayoutRow, BlockLayoutCell and BlockLayoutCellData metadata (SAPUI5 1.153.0). */
export const ui5BlockLayoutMetadata = createMetadata(
  'sap.ui.layout.BlockLayout',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    background: { name: 'background', type: 'sap.ui.layout.BlockBackgroundType', defaultValue: 'Default', group: 'Appearance' },
    keepFontSize: { name: 'keepFontSize', type: 'boolean', defaultValue: false, group: 'Behavior' },
  },
  { content: { name: 'content', type: 'sap.ui.layout.BlockLayoutRow', multiple: true, singularName: 'content' } },
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'content' },
)

export const ui5BlockLayoutRowMetadata = createMetadata(
  'sap.ui.layout.BlockLayoutRow',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    scrollable: { name: 'scrollable', type: 'boolean', defaultValue: false, group: 'Appearance' },
    rowColorSet: { name: 'rowColorSet', type: 'sap.ui.layout.BlockRowColorSets', defaultValue: null, group: 'Appearance' },
  },
  { content: { name: 'content', type: 'sap.ui.layout.BlockLayoutCell', multiple: true, singularName: 'content' } },
  { accentCells: { name: 'accentCells', type: 'sap.ui.layout.BlockLayoutCell', multiple: true, singularName: 'accentCell' } },
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'content' },
)

export const ui5BlockLayoutCellMetadata = createMetadata(
  'sap.ui.layout.BlockLayoutCell',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Appearance' },
    titleAlignment: { name: 'titleAlignment', type: 'sap.ui.core.HorizontalAlign', defaultValue: 'Begin', group: 'Appearance' },
    titleLevel: { name: 'titleLevel', type: 'sap.ui.core.TitleLevel', defaultValue: 'Auto', group: 'Appearance' },
    width: { name: 'width', type: 'int', defaultValue: 0, group: 'Appearance' },
    backgroundColorSet: { name: 'backgroundColorSet', type: 'sap.ui.layout.BlockLayoutCellColorSet', defaultValue: null, group: 'Appearance' },
    backgroundColorShade: { name: 'backgroundColorShade', type: 'sap.ui.layout.BlockLayoutCellColorShade', defaultValue: null, group: 'Appearance' },
  },
  {
    content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' },
    titleLink: { name: 'titleLink', type: 'sap.ui.core.Control', multiple: false },
  },
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
