import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.FeedContent metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5FeedContentMetadata = createMetadata(
  'sap.m.FeedContent',
  'sap.m',
  ui5ControlMetadata,
  {
    size: { name: 'size', type: 'sap.m.Size', defaultValue: 'Auto', group: 'Misc', deprecatedSince: '1.38.0' },
    contentText: { name: 'contentText', type: 'string', defaultValue: null, group: 'Misc' },
    subheader: { name: 'subheader', type: 'string', defaultValue: null, group: 'Misc' },
    value: { name: 'value', type: 'string', defaultValue: null, group: 'Misc' },
    valueColor: { name: 'valueColor', type: 'sap.m.ValueColor', defaultValue: null, group: 'Misc' },
    truncateValueTo: { name: 'truncateValueTo', type: 'int', defaultValue: 4, group: 'Misc' },
  },
  {
    _contentTextAgr: { name: '_contentTextAgr', type: 'sap.m.Text', multiple: false, visibility: 'hidden' },
  },
  {},
  { press: { name: 'press', type: 'sap.ui.base.Event' } },
  {},
  ['getAltText', 'getTooltip_AsString'],
  { stereotype: 'control', defaultAggregationName: '_contentTextAgr' },
)
