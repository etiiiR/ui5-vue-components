import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5LightBoxMetadata = createMetadata(
  'sap.m.LightBox',
  'sap.m',
  ui5ControlMetadata,
  {},
  {
    imageContent: { name: 'imageContent', type: 'sap.m.LightBoxItem', multiple: true, bindable: true, singularName: 'imageContent' },
  },
  {},
  {},
  {},
  ['open', 'close', 'isOpen', 'invalidate', 'forceInvalidate'],
  { stereotype: 'control', interfaces: ['sap.ui.core.PopupInterface'], defaultAggregationName: 'imageContent' },
)
