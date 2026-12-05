import { ui5ColorPaletteDefaultColors } from './ui5ColorPalette'
import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Metadata from OpenUI5 1.153.0 sap.m.ColorPalettePopover. */
export const ui5ColorPalettePopoverMetadata = createMetadata(
  'sap.m.ColorPalettePopover',
  'sap.m',
  ui5ControlMetadata,
  {
    defaultColor: { name: 'defaultColor', type: 'sap.ui.core.CSSColor', defaultValue: null, group: 'Appearance' },
    colors: { name: 'colors', type: 'sap.ui.core.CSSColor[]', defaultValue: [...ui5ColorPaletteDefaultColors], group: 'Appearance' },
    selectedColor: { name: 'selectedColor', type: 'sap.ui.core.CSSColor', defaultValue: null, since: '1.122.0' },
    showDefaultColorButton: { name: 'showDefaultColorButton', type: 'boolean', defaultValue: true, group: 'Appearance' },
    showMoreColorsButton: { name: 'showMoreColorsButton', type: 'boolean', defaultValue: true, group: 'Appearance' },
    showRecentColorsSection: { name: 'showRecentColorsSection', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.74.0' },
    displayMode: { name: 'displayMode', type: 'sap.ui.unified.ColorPickerDisplayMode', defaultValue: 'Default', group: 'Appearance', since: '1.70.0' },
  },
  {},
  {},
  {
    colorSelect: { name: 'colorSelect', type: 'sap.m.ColorPalettePopover.ColorSelectEvent', parameters: { value: { name: 'value', type: 'sap.ui.core.CSSColor' }, defaultAction: { name: 'defaultAction', type: 'boolean' } } },
    liveChange: { name: 'liveChange', type: 'sap.m.ColorPalettePopover.LiveChangeEvent', parameters: { r: { name: 'r', type: 'int' }, g: { name: 'g', type: 'int' }, b: { name: 'b', type: 'int' }, h: { name: 'h', type: 'int' }, s: { name: 's', type: 'int' }, v: { name: 'v', type: 'int' }, l: { name: 'l', type: 'int' }, hex: { name: 'hex', type: 'string' }, alpha: { name: 'alpha', type: 'string' } } },
  },
  {},
  ['openBy', 'close', 'setColorPickerSelectedColor', 'getDomRef'],
  { stereotype: 'control' },
)
