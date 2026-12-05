import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.WheelSliderContainer metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5WheelSliderContainerMetadata = createMetadata(
  'sap.m.WheelSliderContainer',
  'sap.m',
  ui5ControlMetadata,
  {
    labelText: { name: 'labelText', type: 'string', defaultValue: null },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
  },
  { sliders: { name: 'sliders', type: 'sap.m.WheelSlider', multiple: true } },
  {},
  {},
  {},
  ['getLabelText', 'setLabelText', 'getWidth', 'setWidth', 'getHeight', 'setHeight', 'getSliders', 'addSlider', 'insertSlider', 'removeSlider', 'removeAllSliders', 'destroySliders', 'indexOfSlider'],
  { stereotype: 'control', defaultAggregationName: 'sliders' },
)
