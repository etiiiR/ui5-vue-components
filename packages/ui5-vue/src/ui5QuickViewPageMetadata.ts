import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5QuickViewPageMetadata = createMetadata(
  'sap.m.QuickViewPage',
  'sap.m',
  ui5ControlMetadata,
  {
    pageId: { name: 'pageId', type: 'string', defaultValue: '', group: 'Misc' },
    header: { name: 'header', type: 'string', defaultValue: '', group: 'Misc' },
    title: { name: 'title', type: 'string', defaultValue: '', group: 'Misc' },
    titleUrl: { name: 'titleUrl', type: 'string', defaultValue: '', group: 'Misc' },
    crossAppNavCallback: { name: 'crossAppNavCallback', type: 'object', defaultValue: null, group: 'Misc', deprecated: true },
    description: { name: 'description', type: 'string', defaultValue: '', group: 'Misc' },
    icon: { name: 'icon', type: 'string', defaultValue: '', group: 'Misc', deprecated: true },
    fallbackIcon: { name: 'fallbackIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance', deprecated: true, since: '1.69' },
  },
  { groups: { name: 'groups', type: 'sap.m.QuickViewGroup', multiple: true, singularName: 'group', bindable: true }, avatar: { name: 'avatar', type: 'sap.m.Avatar', multiple: false, bindable: true, since: '1.92' } },
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'groups' },
)
