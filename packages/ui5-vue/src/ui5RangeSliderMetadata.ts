import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5RangeSliderMetadata = createMetadata(
  'sap.m.RangeSlider',
  'sap.m',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Appearance' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    name: { name: 'name', type: 'string', defaultValue: '', group: 'Misc' },
    min: { name: 'min', type: 'float', defaultValue: 0, group: 'Data' },
    max: { name: 'max', type: 'float', defaultValue: 100, group: 'Data' },
    step: { name: 'step', type: 'float', defaultValue: 1, group: 'Data' },
    progress: { name: 'progress', type: 'boolean', defaultValue: true, group: 'Misc' },
    value: { name: 'value', type: 'float', defaultValue: 0, group: 'Data' },
    value2: { name: 'value2', type: 'float', defaultValue: 100, group: 'Data' },
    range: { name: 'range', type: 'float[]', defaultValue: [0, 100], group: 'Data' },
    showHandleTooltip: { name: 'showHandleTooltip', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.31' },
    showAdvancedTooltip: { name: 'showAdvancedTooltip', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.42' },
    inputsAsTooltips: { name: 'inputsAsTooltips', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.42' },
    enableTickmarks: { name: 'enableTickmarks', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.44' },
  },
  {},
  {},
  {
    change: { name: 'change', type: 'sap.m.RangeSlider.ChangeEvent', parameters: { range: { name: 'range', type: 'float[]' } } },
    liveChange: { name: 'liveChange', type: 'sap.m.RangeSlider.LiveChangeEvent', parameters: { range: { name: 'range', type: 'float[]' } } },
  },
  {},
  ['getAccessibilityInfo', 'getFocusDomRef', 'focus', 'getRange', 'setRange', 'getValue2', 'setValue2'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.ui.core.ISemanticFormContent', 'sap.m.IToolbarInteractiveControl'] },
)
