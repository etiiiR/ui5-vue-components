import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.LinkTileContent metadata from pinned OpenUI5 1.153.0 source. */
export const ui5LinkTileContentMetadata = createMetadata(
  'sap.m.LinkTileContent',
  'sap.m',
  ui5ElementMetadata,
  {
    iconSrc: { name: 'iconSrc', type: 'sap.ui.core.URI', defaultValue: null, group: 'Data' },
    linkText: { name: 'linkText', type: 'string', defaultValue: '', group: 'Data' },
    linkHref: { name: 'linkHref', type: 'sap.ui.core.URI', defaultValue: null, group: 'Data' },
  },
  {},
  {},
  { linkPress: { name: 'linkPress', type: 'sap.m.LinkTileContent.LinkPressEvent', allowPreventDefault: true, parameters: { ctrlKey: { name: 'ctrlKey', type: 'boolean' }, metaKey: { name: 'metaKey', type: 'boolean' } } } },
  {},
  ['getLinkTileContentInstance'],
  { stereotype: 'element' },
)
