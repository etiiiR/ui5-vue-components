import { ui5ColorPaletteDefaultColors } from './ui5ColorPalette'
import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Metadata from OpenUI5 1.153.0 sap.m.ColorPalette. */
export const ui5ColorPaletteMetadata = createMetadata(
  'sap.m.ColorPalette',
  'sap.m',
  ui5ControlMetadata,
  {
    colors: { name: 'colors', type: 'sap.ui.core.CSSColor[]', defaultValue: [...ui5ColorPaletteDefaultColors], group: 'Appearance' },
    selectedColor: { name: 'selectedColor', type: 'sap.ui.core.CSSColor', defaultValue: null, group: 'Data', since: '1.122.0', bindable: true },
    _isInPopover: { name: '_isInPopover', type: 'boolean', defaultValue: false, visibility: 'hidden' },
  },
  {
    _defaultColorButton: { name: '_defaultColorButton', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
    _moreColorsButton: { name: '_moreColorsButton', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    colorSelect: { name: 'colorSelect', type: 'sap.m.ColorPalette.ColorSelectEvent', parameters: { value: { name: 'value', type: 'sap.ui.core.CSSColor' }, defaultAction: { name: 'defaultAction', type: 'boolean' } } },
    liveChange: { name: 'liveChange', type: 'sap.m.ColorPalette.LiveChangeEvent', parameters: { r: { name: 'r', type: 'int' }, g: { name: 'g', type: 'int' }, b: { name: 'b', type: 'int' }, h: { name: 'h', type: 'int' }, s: { name: 's', type: 'int' }, v: { name: 'v', type: 'int' }, l: { name: 'l', type: 'int' }, hex: { name: 'hex', type: 'string' }, alpha: { name: 'alpha', type: 'string' } } },
  },
  {},
  ['setColorPickerSelectedColor', 'pushToRecentColors', '_setDefaultColor', '_getDefaultColor', '_setShowDefaultColorButton', '_getShowDefaultColorButton', '_setShowMoreColorsButton', '_getShowMoreColorsButton', '_setShowRecentColorsSection', '_getShowRecentColorsSection', '_getRecentColors', '_setDisplayMode', '_getDisplayMode'],
  { stereotype: 'control' },
)
