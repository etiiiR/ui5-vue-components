import type { Ui5GenericTileProps, Ui5GenericTileScope } from './ui5GenericTile'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5SlideTileSizeBehavior = 'Responsive' | 'Small'
export interface Ui5SlideTileItem extends Pick<Ui5GenericTileProps, 'id' | 'mode' | 'header' | 'subheader' | 'failedText' | 'size' | 'frameType' | 'systemInfo' | 'appShortcut' | 'backgroundImage' | 'headerImage' | 'state' | 'imageDescription' | 'url' | 'width' | 'tileContent'> {
  id: string
}
export interface Ui5SlideTileProps {
  id?: string
  displayTime?: number
  transitionTime?: number
  scope?: Ui5GenericTileScope
  sizeBehavior?: Ui5SlideTileSizeBehavior
  width?: string
  height?: string
  tiles?: Ui5SlideTileItem[]
}
export interface Ui5SlideTilePressEvent {
  readonly type: 'press'
  readonly target: Ui5SlideTilePublicApi
  readonly parameters: Readonly<{ scope: Ui5GenericTileScope, action?: string, domRef?: Element | null }>
  getSource: () => Ui5SlideTilePublicApi
  getParameter: (name: 'scope' | 'action' | 'domRef') => Ui5GenericTileScope | string | Element | null | undefined
  getParameters: () => Ui5SlideTilePressEvent['parameters']
}
export interface Ui5SlideTilePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getDisplayTime: () => number
  setDisplayTime: (value: number) => Ui5SlideTilePublicApi
  getTransitionTime: () => number
  setTransitionTime: (value: number) => Ui5SlideTilePublicApi
  getScope: () => Ui5GenericTileScope
  setScope: (value: Ui5GenericTileScope) => Ui5SlideTilePublicApi
  getSizeBehavior: () => Ui5SlideTileSizeBehavior
  setSizeBehavior: (value: Ui5SlideTileSizeBehavior) => Ui5SlideTilePublicApi
  getTiles: () => Ui5SlideTileItem[]
  addTile: (tile: Ui5SlideTileItem) => Ui5SlideTilePublicApi
  insertTile: (tile: Ui5SlideTileItem, index: number) => Ui5SlideTilePublicApi
  removeTile: (tile: Ui5SlideTileItem | number) => Ui5SlideTileItem | null
  removeAllTiles: () => Ui5SlideTileItem[]
  indexOfTile: (tile: Ui5SlideTileItem) => number
  next: () => Ui5SlideTilePublicApi
  previous: () => Ui5SlideTilePublicApi
  toggleAnimation: () => Ui5SlideTilePublicApi
  getCurrentTileIndex: () => number
}
