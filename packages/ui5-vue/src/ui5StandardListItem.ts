import type { VNode } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps, Ui5ListItemTextDirection } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import type { Ui5ObjectStatusState } from './ui5ObjectStatus'

export type Ui5StandardListItemInfoState = Ui5ObjectStatusState

export interface Ui5StandardListItemProps extends Ui5ListItemBaseProps {
  avatar?: VNode | null
  title?: string | null
  description?: string | null
  icon?: string | null
  iconInset?: boolean
  iconDensityAware?: boolean
  activeIcon?: string | null
  info?: string | null
  infoState?: Ui5StandardListItemInfoState
  infoIcon?: string | null
  adaptTitleSize?: boolean
  titleTextDirection?: Ui5ListItemTextDirection
  infoTextDirection?: Ui5ListItemTextDirection
  wrapping?: boolean
  infoStateInverted?: boolean
  wrapCharLimit?: number
}

export type Ui5StandardListItemProperty = Exclude<keyof Ui5StandardListItemProps, 'id' | 'ariaLabelledBy'>

export interface Ui5StandardListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5StandardListItemPublicApi>, Ui5ControlStyleClassApi<Ui5StandardListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5StandardListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5StandardListItemProperty, value: string | number | boolean | null) => Ui5StandardListItemPublicApi
  getTitle: () => string
  setTitle: (value: string | null) => Ui5StandardListItemPublicApi
  getDescription: () => string
  setDescription: (value: string | null) => Ui5StandardListItemPublicApi
  getIcon: () => string
  setIcon: (value: string | null) => Ui5StandardListItemPublicApi
  getIconInset: () => boolean
  setIconInset: (value: boolean) => Ui5StandardListItemPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5StandardListItemPublicApi
  getActiveIcon: () => string
  setActiveIcon: (value: string | null) => Ui5StandardListItemPublicApi
  getInfo: () => string
  setInfo: (value: string | null) => Ui5StandardListItemPublicApi
  getInfoState: () => Ui5StandardListItemInfoState
  setInfoState: (value: Ui5StandardListItemInfoState) => Ui5StandardListItemPublicApi
  getInfoIcon: () => string
  setInfoIcon: (value: string | null) => Ui5StandardListItemPublicApi
  getAdaptTitleSize: () => boolean
  setAdaptTitleSize: (value: boolean) => Ui5StandardListItemPublicApi
  getTitleTextDirection: () => Ui5ListItemTextDirection
  setTitleTextDirection: (value: Ui5ListItemTextDirection) => Ui5StandardListItemPublicApi
  getInfoTextDirection: () => Ui5ListItemTextDirection
  setInfoTextDirection: (value: Ui5ListItemTextDirection) => Ui5StandardListItemPublicApi
  getWrapping: () => boolean
  setWrapping: (value: boolean) => Ui5StandardListItemPublicApi
  getInfoStateInverted: () => boolean
  setInfoStateInverted: (value: boolean) => Ui5StandardListItemPublicApi
  getWrapCharLimit: () => number
  setWrapCharLimit: (value: number) => Ui5StandardListItemPublicApi
  getMode: () => ''
  getContentAnnouncement: () => string
  getAvatar: () => VNode | null
  setAvatar: (avatar: VNode | null) => Ui5StandardListItemPublicApi
  destroyAvatar: () => Ui5StandardListItemPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5StandardListItemPublicApi
}
