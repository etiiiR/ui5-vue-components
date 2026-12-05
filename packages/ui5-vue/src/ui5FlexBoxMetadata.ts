import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.FlexBox metadata as exposed by the pinned OpenUI5 source. */
export const ui5FlexBoxMetadata = createMetadata(
  'sap.m.FlexBox',
  'sap.m',
  ui5ControlMetadata,
  {
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Dimension' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Dimension' },
    displayInline: { name: 'displayInline', type: 'boolean', defaultValue: false, group: 'Appearance' },
    direction: { name: 'direction', type: 'sap.m.FlexDirection', defaultValue: 'Row', group: 'Appearance' },
    fitContainer: { name: 'fitContainer', type: 'boolean', defaultValue: false, group: 'Appearance' },
    renderType: { name: 'renderType', type: 'sap.m.FlexRendertype', defaultValue: 'Div', group: 'Misc' },
    justifyContent: { name: 'justifyContent', type: 'sap.m.FlexJustifyContent', defaultValue: 'Start', group: 'Appearance' },
    alignItems: { name: 'alignItems', type: 'sap.m.FlexAlignItems', defaultValue: 'Stretch', group: 'Appearance' },
    wrap: { name: 'wrap', type: 'sap.m.FlexWrap', defaultValue: 'NoWrap', group: 'Appearance' },
    alignContent: { name: 'alignContent', type: 'sap.m.FlexAlignContent', defaultValue: 'Stretch', group: 'Appearance' },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Transparent', group: 'Appearance' },
    gap: { name: 'gap', type: 'sap.ui.core.CSSGapShortHand', defaultValue: '', group: 'Appearance', since: '1.134' },
    rowGap: { name: 'rowGap', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Appearance', since: '1.134' },
    columnGap: { name: 'columnGap', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Appearance', since: '1.134' },
  },
  { items: { name: 'items', type: 'sap.ui.core.Control', multiple: true, singularName: 'item' } },
  {},
  {},
  {},
  ['getItems', 'getAccessibilityInfo'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
