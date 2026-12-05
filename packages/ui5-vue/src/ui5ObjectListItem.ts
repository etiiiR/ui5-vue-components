import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import type { Ui5ObjectAttributeProps } from './ui5ObjectAttribute'
import type { Ui5ObjectMarkerProps } from './ui5ObjectMarker'
import type { Ui5ObjectNumberState } from './ui5ObjectNumber'
import type { Ui5ObjectStatusProps } from './ui5ObjectStatus'

export type Ui5ObjectListItemTextDirection = 'Inherit' | 'LTR' | 'RTL'
export interface Ui5ObjectListItemProps extends Ui5ListItemBaseProps {
  title?: string | null
  number?: string | null
  numberUnit?: string | null
  intro?: string | null
  icon?: string | null
  activeIcon?: string | null
  iconDensityAware?: boolean
  markFavorite?: boolean | null
  markFlagged?: boolean | null
  showMarkers?: boolean | null
  numberState?: Ui5ObjectNumberState
  titleTextDirection?: Ui5ObjectListItemTextDirection
  introTextDirection?: Ui5ObjectListItemTextDirection
  numberTextDirection?: Ui5ObjectListItemTextDirection
  markLocked?: boolean
  attributes?: Ui5ObjectAttributeProps[]
  firstStatus?: Ui5ObjectStatusProps | null
  secondStatus?: Ui5ObjectStatusProps | null
  markers?: Ui5ObjectMarkerProps[]
}
export interface Ui5ObjectListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5ObjectListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5ObjectListItemPublicApi
  getNumber: () => string | null
  setNumber: (value: string | null) => Ui5ObjectListItemPublicApi
  getNumberUnit: () => string | null
  setNumberUnit: (value: string | null) => Ui5ObjectListItemPublicApi
  getIntro: () => string | null
  setIntro: (value: string | null) => Ui5ObjectListItemPublicApi
  getIcon: () => string | null
  setIcon: (value: string | null) => Ui5ObjectListItemPublicApi
  getNumberState: () => Ui5ObjectListItemProps['numberState']
  setNumberState: (value: Ui5ObjectListItemProps['numberState']) => Ui5ObjectListItemPublicApi
  getAttributes: () => Ui5ObjectAttributeProps[]
  addAttribute: (attribute: Ui5ObjectAttributeProps) => Ui5ObjectListItemPublicApi
  insertAttribute: (attribute: Ui5ObjectAttributeProps, index: number) => Ui5ObjectListItemPublicApi
  removeAttribute: (attribute: Ui5ObjectAttributeProps | number) => Ui5ObjectAttributeProps | null
  removeAllAttributes: () => Ui5ObjectAttributeProps[]
}
