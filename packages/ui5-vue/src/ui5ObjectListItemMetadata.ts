import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

export const ui5ObjectListItemMetadata = createMetadata(
  'sap.m.ObjectListItem',
  'sap.m',
  ui5ListItemBaseMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Misc' },
    number: { name: 'number', type: 'string', defaultValue: null, group: 'Misc' },
    numberUnit: { name: 'numberUnit', type: 'string', defaultValue: null, group: 'Misc' },
    intro: { name: 'intro', type: 'string', defaultValue: null, group: 'Misc' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    activeIcon: { name: 'activeIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Misc' },
    markFavorite: { name: 'markFavorite', type: 'boolean', defaultValue: null, group: 'Misc', deprecated: true },
    markFlagged: { name: 'markFlagged', type: 'boolean', defaultValue: null, group: 'Misc', deprecated: true },
    showMarkers: { name: 'showMarkers', type: 'boolean', defaultValue: null, group: 'Misc', deprecated: true },
    numberState: { name: 'numberState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Misc', since: '1.16' },
    titleTextDirection: { name: 'titleTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    introTextDirection: { name: 'introTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    numberTextDirection: { name: 'numberTextDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    markLocked: { name: 'markLocked', type: 'boolean', defaultValue: false, group: 'Misc', deprecated: true },
  },
  {
    attributes: { name: 'attributes', type: 'sap.m.ObjectAttribute', multiple: true, singularName: 'attribute' },
    firstStatus: { name: 'firstStatus', type: 'sap.m.ObjectStatus', multiple: false },
    secondStatus: { name: 'secondStatus', type: 'sap.m.ObjectStatus', multiple: false },
    markers: { name: 'markers', type: 'sap.m.ObjectMarker', multiple: true, singularName: 'marker' },
    _objectNumber: { name: '_objectNumber', type: 'sap.m.ObjectNumber', multiple: false, visibility: 'hidden' },
  },
  {},
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'attributes' },
)
