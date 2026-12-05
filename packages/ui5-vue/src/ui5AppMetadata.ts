import { createMetadata } from './ui5InputBaseMetadata'
import { ui5NavContainerMetadata } from './ui5NavContainerMetadata'

export const ui5AppMetadata = createMetadata(
  'sap.m.App',
  'sap.m',
  ui5NavContainerMetadata,
  {
    homeIcon: { name: 'homeIcon', type: 'any', defaultValue: null, group: 'Misc' },
    backgroundColor: { name: 'backgroundColor', type: 'string', defaultValue: null, group: 'Appearance', since: '1.11.2' },
    backgroundImage: { name: 'backgroundImage', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance', since: '1.11.2' },
    backgroundRepeat: { name: 'backgroundRepeat', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.11.2' },
    backgroundOpacity: { name: 'backgroundOpacity', type: 'float', defaultValue: 1, group: 'Appearance', since: '1.11.2' },
    mobileWebAppCapable: { name: 'mobileWebAppCapable', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.58' },
    isTopLevel: { name: 'isTopLevel', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.91' },
  },
  {},
  {},
  { orientationChange: { name: 'orientationChange', type: 'sap.m.App.OrientationChangeEvent', deprecated: true, parameters: { landscape: { name: 'landscape', type: 'boolean' } } } },
  {},
  ['setBackgroundOpacity'],
  { stereotype: 'control' },
)
