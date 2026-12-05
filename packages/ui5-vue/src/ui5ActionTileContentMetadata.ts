import { createMetadata } from './ui5InputBaseMetadata'
import { ui5TileContentMetadata } from './ui5TileContentMetadata'

/** Metadata for the subclass declared by OpenUI5 `ActionTileContent.js`. */
export const ui5ActionTileContentMetadata = createMetadata(
  'sap.m.ActionTileContent',
  'sap.m',
  ui5TileContentMetadata,
  {},
  {
    headerLink: { name: 'headerLink', type: 'sap.m.Link', multiple: false },
    attributes: { name: 'attributes', type: 'sap.m.TileAttribute', multiple: true },
  },
  {},
  {
    linkPress: { name: 'linkPress', type: 'sap.m.ActionTileContent.LinkPressEvent', parameters: { ctrlKey: { name: 'ctrlKey', type: 'boolean' }, metaKey: { name: 'metaKey', type: 'boolean' }, attribute: { name: 'attribute', type: 'sap.m.TileAttribute' }, link: { name: 'link', type: 'sap.m.Link' } } },
  },
  {},
  ['getAltText', 'getHeaderLink', 'setHeaderLink', 'getAttributes', 'addAttribute', 'insertAttribute', 'removeAttribute', 'removeAllAttributes', 'destroyAttributes', 'attachLinkPress', 'detachLinkPress', 'fireLinkPress'],
  { stereotype: 'control', defaultAggregationName: 'attributes' },
)
