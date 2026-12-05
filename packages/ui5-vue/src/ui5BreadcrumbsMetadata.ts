import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.Breadcrumbs metadata based on the pinned OpenUI5 1.153.0 source. */
export const ui5BreadcrumbsMetadata = createMetadata(
  'sap.m.Breadcrumbs',
  'sap.m',
  ui5ControlMetadata,
  {
    currentLocationText: { name: 'currentLocationText', type: 'string', defaultValue: null, group: 'Data' },
    separatorStyle: { name: 'separatorStyle', type: 'sap.m.BreadcrumbsSeparatorStyle', defaultValue: 'Slash', group: 'Appearance', since: '1.69.0' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  {
    currentLocation: { name: 'currentLocation', type: 'sap.m.Link', multiple: false, since: '1.123.0' },
    links: { name: 'links', type: 'sap.m.Link', multiple: true, singularName: 'link' },
  },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.92.0' } },
  {},
  {},
  ['getCurrentLocation', 'setCurrentLocation', 'insertLink', 'addLink', 'removeLink', 'removeAllLinks', 'indexOfLink'],
  { stereotype: 'control', defaultAggregationName: 'links', interfaces: ['sap.m.IBreadcrumbs', 'sap.m.IOverflowToolbarContent', 'sap.m.IToolbarInteractiveControl', 'sap.ui.core.IShrinkable'] },
)
