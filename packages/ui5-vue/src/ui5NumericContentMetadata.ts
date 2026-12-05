import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.NumericContent metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5NumericContentMetadata = createMetadata(
  'sap.m.NumericContent',
  'sap.m',
  ui5ControlMetadata,
  {
    animateTextChange: { name: 'animateTextChange', type: 'boolean', defaultValue: true, group: 'Behavior' },
    formatterValue: { name: 'formatterValue', type: 'boolean', defaultValue: false, group: 'Data' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance' },
    iconDescription: { name: 'iconDescription', type: 'string', defaultValue: null, group: 'Accessibility' },
    indicator: { name: 'indicator', type: 'sap.m.DeviationIndicator', defaultValue: 'None', group: 'Appearance' },
    nullifyValue: { name: 'nullifyValue', type: 'boolean', defaultValue: true, group: 'Behavior' },
    scale: { name: 'scale', type: 'string', defaultValue: null, group: 'Appearance' },
    size: { name: 'size', type: 'sap.m.Size', defaultValue: 'Auto', group: 'Appearance', deprecatedSince: '1.38.0' },
    truncateValueTo: { name: 'truncateValueTo', type: 'int', defaultValue: null, group: 'Appearance' },
    value: { name: 'value', type: 'string', defaultValue: null, group: 'Data' },
    valueColor: { name: 'valueColor', type: 'sap.m.ValueColor', defaultValue: 'Neutral', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    withMargin: { name: 'withMargin', type: 'boolean', defaultValue: true, group: 'Appearance' },
    state: { name: 'state', type: 'sap.m.LoadState', defaultValue: 'Loaded', group: 'Behavior' },
    adaptiveFontSize: { name: 'adaptiveFontSize', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  {},
  {},
  { press: { name: 'press', type: 'sap.ui.base.Event' } },
  {},
  ['getAltText', 'getTooltip_AsString'],
  { stereotype: 'control' },
)
