import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5SliderTooltipBaseMetadata = createMetadata(
  'sap.m.SliderTooltipBase',
  'sap.m',
  ui5ControlMetadata,
  {},
  {},
  {},
  {},
  {},
  ['getValue', 'setValue', 'sliderValueChanged'],
  { stereotype: 'control' },
)
