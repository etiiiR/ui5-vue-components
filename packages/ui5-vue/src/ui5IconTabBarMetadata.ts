import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5IconTabBarMetadata = createMetadata(
  'sap.m.IconTabBar',
  'sap.m',
  ui5ControlMetadata,
  {
    showSelection: { name: 'showSelection', type: 'boolean', defaultValue: true, group: 'Misc', deprecatedSince: '1.15' },
    expandable: { name: 'expandable', type: 'boolean', defaultValue: true, group: 'Misc' },
    expanded: { name: 'expanded', type: 'boolean', defaultValue: true, group: 'Misc' },
    selectedKey: { name: 'selectedKey', type: 'string', defaultValue: null, group: 'Data' },
    upperCase: { name: 'upperCase', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.22' },
    stretchContentHeight: { name: 'stretchContentHeight', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.26' },
    applyContentPadding: { name: 'applyContentPadding', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.26' },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Solid', group: 'Appearance', since: '1.26' },
    headerMode: { name: 'headerMode', type: 'sap.m.IconTabHeaderMode', defaultValue: 'Standard', group: 'Appearance', since: '1.40' },
    showOverflowSelectList: { name: 'showOverflowSelectList', type: 'boolean', defaultValue: false, group: 'Appearance', deprecatedSince: '1.77' },
    headerBackgroundDesign: { name: 'headerBackgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Solid', group: 'Appearance', since: '1.44' },
    enableTabReordering: { name: 'enableTabReordering', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.46' },
    maxNestingLevel: { name: 'maxNestingLevel', type: 'int', defaultValue: 0, group: 'Behavior', since: '1.79' },
    tabDensityMode: { name: 'tabDensityMode', type: 'sap.m.IconTabDensityMode', defaultValue: 'Cozy', group: 'Appearance', since: '1.56' },
    ariaTexts: { name: 'ariaTexts', type: 'object', defaultValue: null, group: 'Accessibility', since: '1.78' },
    tabsOverflowMode: { name: 'tabsOverflowMode', type: 'sap.m.TabsOverflowMode', defaultValue: 'End', group: 'Behavior', since: '1.90' },
  },
  {
    items: { name: 'items', type: 'sap.m.IconTab', multiple: true, singularName: 'item' },
    content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' },
  },
  {},
  {
    select: { name: 'select', parameters: { item: { name: 'item', type: 'sap.m.IconTabFilter' }, key: { name: 'key', type: 'string' }, previousKey: { name: 'previousKey', type: 'string' }, selectedItem: { name: 'selectedItem', type: 'sap.m.IconTabFilter', deprecatedSince: '1.15' }, selectedKey: { name: 'selectedKey', type: 'string', deprecatedSince: '1.15' } } },
    expand: { name: 'expand', parameters: { expand: { name: 'expand', type: 'boolean' }, collapse: { name: 'collapse', type: 'boolean' } } },
  },
  {},
  ['getFocusDomRef', 'setExpanded', 'getSelectedItem'],
  { stereotype: 'control', interfaces: ['sap.m.ObjectHeaderContainer', 'sap.f.IDynamicPageStickyContent'], defaultAggregationName: 'items' },
)
