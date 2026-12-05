import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.NewsContent metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5NewsContentMetadata = createMetadata(
  'sap.m.NewsContent',
  'sap.m',
  ui5ControlMetadata,
  {
    size: { name: 'size', type: 'sap.m.Size', defaultValue: 'Auto', group: 'Misc', deprecatedSince: '1.38.0' },
    contentText: { name: 'contentText', type: 'string', defaultValue: null, group: 'Misc' },
    subheader: { name: 'subheader', type: 'string', defaultValue: null, group: 'Misc' },
  },
  {
    _contentText: { name: '_contentText', type: 'sap.m.FormattedText', multiple: false, visibility: 'hidden' },
    _subHeaderText: { name: '_subHeaderText', type: 'sap.m.FormattedText', multiple: false, visibility: 'hidden' },
  },
  {},
  { press: { name: 'press', type: 'sap.m.NewsContent.PressEvent' } },
  {},
  ['getAltText', 'getTooltip_AsString'],
  { stereotype: 'control' },
)
