import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5PullToRefreshMetadata = createMetadata(
  'sap.m.PullToRefresh',
  'sap.m',
  ui5ControlMetadata,
  {
    description: { name: 'description', type: 'string', defaultValue: null, group: 'Misc' },
    showIcon: { name: 'showIcon', type: 'boolean', defaultValue: false, group: 'Appearance' },
    customIcon: { name: 'customIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  { customData: { name: 'customData', type: 'sap.ui.core.CustomData', multiple: true, singularName: 'customData' } },
  {},
  { refresh: { name: 'refresh', type: 'sap.ui.base.Event' } },
  {},
  ['hide', 'getAccessibilityInfo', 'getFocusDomRef', 'focus'],
  { stereotype: 'control' },
)
