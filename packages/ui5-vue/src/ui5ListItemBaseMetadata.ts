import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.ListItemBase metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ListItemBaseMetadata = createMetadata(
  'sap.m.ListItemBase',
  'sap.m',
  ui5ControlMetadata,
  {
    type: { name: 'type', type: 'sap.m.ListType', defaultValue: 'Inactive', group: 'Misc' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance', bindable: true },
    unread: { name: 'unread', type: 'boolean', defaultValue: false, group: 'Misc' },
    selected: { name: 'selected', type: 'boolean', defaultValue: false, group: 'Misc', bindable: true },
    counter: { name: 'counter', type: 'int', defaultValue: null, group: 'Misc' },
    highlight: { name: 'highlight', type: 'string', defaultValue: 'None', group: 'Appearance', since: '1.44.0' },
    highlightText: { name: 'highlightText', type: 'string', defaultValue: '', group: 'Misc', since: '1.62' },
    navigated: { name: 'navigated', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.72' },
  },
  {
    actions: { name: 'actions', type: 'sap.m.ListItemActionBase', multiple: true, since: '1.137' },
  },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.28.0' } },
  {
    tap: { name: 'tap', type: 'sap.m.ListItemBase.TapEvent', deprecatedSince: '1.20.0' },
    detailTap: { name: 'detailTap', type: 'sap.m.ListItemBase.DetailTapEvent', deprecatedSince: '1.20.0' },
    press: { name: 'press', type: 'sap.m.ListItemBase.PressEvent' },
    detailPress: { name: 'detailPress', type: 'sap.m.ListItemBase.DetailPressEvent' },
  },
  {},
  ['getAccessibilityInfo', 'isIncludedIntoSelection'],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
