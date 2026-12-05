import type { Ui5GenericTilePressEvent, Ui5GenericTileProps, Ui5GenericTilePublicApi } from './ui5GenericTile'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ActionTilePriority = 'None' | 'Low' | 'Medium' | 'High' | 'VeryHigh'
export type Ui5ActionTileValueState = 'None' | 'Success' | 'Warning' | 'Error' | 'Information'

export interface Ui5ActionTileProps extends Ui5GenericTileProps {
  /** Native Vue listeners are passed directly to the inherited control. */
  'onPress'?: (event: Ui5GenericTilePressEvent) => void
  'onUpdate:enableDynamicHeight'?: (value: boolean) => void
  'onUpdate:enableIconFrame'?: (value: boolean) => void
  'onUpdate:priority'?: (value: Ui5ActionTilePriority) => void
  'onUpdate:priorityText'?: (value: string | null) => void
  'onUpdate:badgeIcon'?: (value: string) => void
  'onUpdate:badgeValueState'?: (value: Ui5ActionTileValueState) => void

  'enableDynamicHeight'?: boolean
  'enableIconFrame'?: boolean
  'priority'?: Ui5ActionTilePriority
  'priorityText'?: string | null
  'badgeIcon'?: string
  'badgeValueState'?: Ui5ActionTileValueState
}

type Ui5ActionTileInheritedApi = {
  [Name in keyof Ui5GenericTilePublicApi]: Ui5GenericTilePublicApi[Name] extends (...args: infer Args) => Ui5GenericTilePublicApi
    ? (...args: Args) => Ui5ActionTilePublicApi
    : Ui5GenericTilePublicApi[Name]
}

export interface Ui5ActionTilePublicApi extends Omit<Ui5ActionTileInheritedApi, 'getMetadata' | 'isA'> {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getEnableDynamicHeight: () => boolean
  setEnableDynamicHeight: (value: boolean) => Ui5ActionTilePublicApi
  getEnableIconFrame: () => boolean
  setEnableIconFrame: (value: boolean) => Ui5ActionTilePublicApi
  getPriority: () => Ui5ActionTilePriority
  setPriority: (value: Ui5ActionTilePriority) => Ui5ActionTilePublicApi
  getPriorityText: () => string | null
  setPriorityText: (value: string | null) => Ui5ActionTilePublicApi
  getBadgeIcon: () => string
  setBadgeIcon: (value: string) => Ui5ActionTilePublicApi
  getBadgeValueState: () => Ui5ActionTileValueState
  setBadgeValueState: (value: Ui5ActionTileValueState) => Ui5ActionTilePublicApi
  _getIconFrame: () => unknown | null
}
