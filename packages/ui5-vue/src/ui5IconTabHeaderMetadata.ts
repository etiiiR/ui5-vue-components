import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5IconTabHeaderMetadata = createMetadata(
  'sap.m.IconTabHeader',
  'sap.m',
  ui5ControlMetadata,
  {
    showSelection: { name: 'showSelection', type: 'boolean', defaultValue: true, group: 'Misc', deprecated: true },
    selectedKey: { name: 'selectedKey', type: 'string', defaultValue: null, group: 'Data', since: '1.15' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Behavior' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    mode: { name: 'mode', type: 'sap.m.IconTabHeaderMode', defaultValue: 'Standard', group: 'Appearance', since: '1.40' },
    showOverflowSelectList: { name: 'showOverflowSelectList', type: 'boolean', defaultValue: false, group: 'Appearance', deprecated: true },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Solid', group: 'Appearance', since: '1.44' },
    enableTabReordering: { name: 'enableTabReordering', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.46' },
    maxNestingLevel: { name: 'maxNestingLevel', type: 'int', defaultValue: 0, group: 'Behavior', since: '1.79' },
    tabDensityMode: { name: 'tabDensityMode', type: 'sap.m.IconTabDensityMode', defaultValue: 'Cozy', group: 'Appearance', since: '1.56' },
    ariaTexts: { name: 'ariaTexts', type: 'object', defaultValue: null, group: 'Accessibility', since: '1.80' },
    tabsOverflowMode: { name: 'tabsOverflowMode', type: 'sap.m.TabsOverflowMode', defaultValue: 'End', group: 'Behavior', since: '1.90' },
  },
  { items: { name: 'items', type: 'sap.m.IconTab', multiple: true, singularName: 'item' } },
  {},
  { select: { name: 'select', parameters: { item: { name: 'item', type: 'sap.m.IconTabFilter' }, key: { name: 'key', type: 'string' }, previousKey: { name: 'previousKey', type: 'string' } } } },
  {},
  ['getFocusDomRef', 'focus'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
