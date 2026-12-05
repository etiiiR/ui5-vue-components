import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5TabContainerMetadata = createMetadata(
  'sap.m.TabContainer',
  'sap.m',
  ui5ControlMetadata,
  {
    showAddNewButton: {
      name: 'showAddNewButton',
      type: 'boolean',
      defaultValue: false,
      group: 'Misc',
    },
    backgroundDesign: {
      name: 'backgroundDesign',
      type: 'sap.m.PageBackgroundDesign',
      defaultValue: 'List',
      group: 'Appearance',
      since: '1.71',
    },
  },
  {
    items: {
      name: 'items',
      type: 'sap.m.TabContainerItem',
      multiple: true,
      singularName: 'item',
    },
  },
  {
    selectedItem: {
      name: 'selectedItem',
      type: 'sap.m.TabContainerItem',
      multiple: false,
    },
  },
  {
    itemClose: {
      name: 'itemClose',
      type: 'sap.ui.base.Event',
      allowPreventDefault: true,
      parameters: { item: { name: 'item', type: 'sap.m.TabContainerItem' } },
    },
    itemSelect: {
      name: 'itemSelect',
      type: 'sap.ui.base.Event',
      allowPreventDefault: true,
      parameters: { item: { name: 'item', type: 'sap.m.TabContainerItem' } },
    },
    addNewButtonPress: {
      name: 'addNewButtonPress',
      type: 'sap.ui.base.Event',
      parameters: {},
    },
  },
  {},
  ['getSelectedItem', 'setSelectedItem'],
  { stereotype: 'control', defaultAggregationName: 'items' },
)
