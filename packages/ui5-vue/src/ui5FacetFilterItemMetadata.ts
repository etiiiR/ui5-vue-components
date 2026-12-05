import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

export const ui5FacetFilterItemMetadata = createMetadata(
  'sap.m.FacetFilterItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    key: { name: 'key', type: 'string', defaultValue: null, group: 'Data' },
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Misc' },
    count: { name: 'count', type: 'int', defaultValue: null, group: 'Misc', deprecated: true },
  },
  {},
  {},
  {},
  {},
  ['getKey', 'setKey', 'getText', 'setText', 'getCount', 'setCount', 'setCounter', 'getContentAnnouncement'],
  { stereotype: 'control' },
)
