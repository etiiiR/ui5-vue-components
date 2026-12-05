import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5ShellMetadata = createMetadata(
  'sap.m.Shell',
  'sap.m',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Misc' },
    logo: { name: 'logo', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance' },
    showLogout: { name: 'showLogout', type: 'boolean', defaultValue: true, group: 'Behavior' },
    headerRightText: { name: 'headerRightText', type: 'string', defaultValue: null, group: 'Data' },
    appWidthLimited: { name: 'appWidthLimited', type: 'boolean', defaultValue: true, group: 'Appearance' },
    backgroundColor: { name: 'backgroundColor', type: 'sap.ui.core.CSSColor', defaultValue: null, group: 'Appearance' },
    backgroundImage: { name: 'backgroundImage', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance' },
    backgroundRepeat: { name: 'backgroundRepeat', type: 'boolean', defaultValue: false, group: 'Appearance' },
    backgroundOpacity: { name: 'backgroundOpacity', type: 'float', defaultValue: 1, group: 'Appearance' },
    homeIcon: { name: 'homeIcon', type: 'object', defaultValue: null, group: 'Misc' },
    titleLevel: { name: 'titleLevel', type: 'sap.ui.core.TitleLevel', defaultValue: 'H1', group: 'Appearance' },
  },
  { app: { name: 'app', type: 'sap.ui.core.Control', multiple: false } },
  {},
  { logout: { name: 'logout', type: 'sap.ui.base.Event' } },
  {},
  ['getApp'],
  { stereotype: 'control', defaultAggregationName: 'app' },
)
