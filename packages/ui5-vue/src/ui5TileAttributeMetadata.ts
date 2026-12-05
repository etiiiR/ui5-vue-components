import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.TileAttribute metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5TileAttributeMetadata = createMetadata(
  'sap.m.TileAttribute',
  'sap.m',
  ui5ControlMetadata,
  {
    key: { name: 'key', type: 'int', defaultValue: 0, group: 'Misc' },
    label: { name: 'label', type: 'string', defaultValue: null, group: 'Misc' },
  },
  {
    contentConfig: { name: 'contentConfig', type: 'sap.m.ContentConfig', multiple: false, bindable: true },
  },
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'contentConfig' },
)
