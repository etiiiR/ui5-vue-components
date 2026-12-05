import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5SlideTileMetadata = createMetadata(
  'sap.m.SlideTile',
  'sap.m',
  ui5ControlMetadata,
  {
    displayTime: { name: 'displayTime', type: 'int', defaultValue: 5000, group: 'Appearance' },
    transitionTime: { name: 'transitionTime', type: 'int', defaultValue: 500, group: 'Appearance' },
    scope: { name: 'scope', type: 'sap.m.GenericTileScope', defaultValue: 'Display', group: 'Misc', since: '1.46.0' },
    sizeBehavior: { name: 'sizeBehavior', type: 'sap.m.TileSizeBehavior', defaultValue: 'Responsive' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance', since: '1.96' },
  },
  { tiles: { name: 'tiles', type: 'sap.m.GenericTile', multiple: true, singularName: 'tile', bindable: true } },
  {},
  { press: { name: 'press', parameters: { scope: { name: 'scope', type: 'sap.m.GenericTileScope' }, action: { name: 'action', type: 'string' }, domRef: { name: 'domRef', type: 'any' } } } },
  {},
  ['next', 'previous', 'toggleAnimation'],
  { stereotype: 'control', defaultAggregationName: 'tiles' },
)
