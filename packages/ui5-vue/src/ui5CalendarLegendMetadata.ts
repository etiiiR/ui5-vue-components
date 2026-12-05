import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5CalendarLegendMetadata = createMetadata(
  'sap.ui.unified.CalendarLegend',
  'sap.ui.unified',
  ui5ControlMetadata,
  {
    standardItems: { name: 'standardItems', type: 'string[]', defaultValue: ['Today', 'Selected', 'WorkingDay', 'NonWorkingDay'], group: 'Misc', since: '1.54.0' },
    columnWidth: { name: 'columnWidth', type: 'sap.ui.core.CSSSize', defaultValue: '120px', group: 'Misc' },
  },
  {
    items: { name: 'items', type: 'sap.ui.unified.CalendarLegendItem', multiple: true, singularName: 'item' },
  },
  {},
  {},
  {},
  [],
  { stereotype: 'control' },
)
