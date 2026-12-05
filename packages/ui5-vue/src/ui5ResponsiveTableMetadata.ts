import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListBaseMetadata } from './ui5ListBaseMetadata'

/**
 * sap.m.Table (SAPUI5 1.153) on top of sap.m.ListBase. Property types and defaults match the
 * runtime: backgroundDesign Translucent, fixedLayout true, popinLayout Block, contextualWidth Inherit.
 */
export const ui5ResponsiveTableMetadata = createMetadata(
  'sap.m.Table',
  'sap.m',
  ui5ListBaseMetadata,
  {
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Translucent', group: 'Appearance' },
    fixedLayout: { name: 'fixedLayout', type: 'any', defaultValue: true, group: 'Behavior' },
    showOverlay: { name: 'showOverlay', type: 'boolean', defaultValue: false, group: 'Appearance' },
    alternateRowColors: { name: 'alternateRowColors', type: 'boolean', defaultValue: false, group: 'Appearance' },
    popinLayout: { name: 'popinLayout', type: 'sap.m.PopinLayout', defaultValue: 'Block', group: 'Appearance' },
    contextualWidth: { name: 'contextualWidth', type: 'string', defaultValue: 'Inherit', group: 'Behavior' },
    autoPopinMode: { name: 'autoPopinMode', type: 'boolean', defaultValue: false, group: 'Behavior' },
    hiddenInPopin: { name: 'hiddenInPopin', type: 'sap.ui.core.Priority[]', defaultValue: null, group: 'Behavior' },
  },
  {
    columns: { name: 'columns', type: 'sap.m.Column', multiple: true, singularName: 'column' },
  },
  {},
  {
    paste: { name: 'paste', type: 'sap.ui.base.Event', allowPreventDefault: true, parameters: { data: { name: 'data', type: 'string[][]' } } },
    popinChanged: { name: 'popinChanged', type: 'sap.ui.base.Event', parameters: { hasPopin: { name: 'hasPopin', type: 'boolean' }, visibleInPopin: { name: 'visibleInPopin', type: 'sap.m.Column[]' }, hiddenInPopin: { name: 'hiddenInPopin', type: 'sap.m.Column[]' } } },
  },
  {},
  ['focus'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
