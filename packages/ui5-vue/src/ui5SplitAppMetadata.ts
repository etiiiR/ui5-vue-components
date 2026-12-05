import { createMetadata } from './ui5InputBaseMetadata'
import { ui5SplitContainerMetadata } from './ui5SplitContainerMetadata'

/** sap.m.SplitApp extends SplitContainer with the home-screen icon property. */
export const ui5SplitAppMetadata = createMetadata(
  'sap.m.SplitApp',
  'sap.m',
  ui5SplitContainerMetadata,
  { homeIcon: { name: 'homeIcon', type: 'any', defaultValue: null, group: 'Misc' } },
  {},
  {},
  { orientationChange: { name: 'orientationChange', deprecated: true, parameters: { landscape: { name: 'landscape', type: 'boolean' } } } },
  {},
  ['getHomeIcon', 'setHomeIcon'],
  { stereotype: 'control' },
)
