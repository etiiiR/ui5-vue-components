import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.ImageContent metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5ImageContentMetadata = createMetadata(
  'sap.m.ImageContent',
  'sap.m',
  ui5ControlMetadata,
  {
    src: { name: 'src', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance' },
    description: { name: 'description', type: 'string', defaultValue: null, group: 'Accessibility' },
  },
  {
    _content: { name: '_content', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    press: { name: 'press', type: 'sap.m.ImageContent.PressEvent' },
  },
  {},
  ['getAltText'],
  { stereotype: 'control', defaultAggregationName: '_content' },
)
