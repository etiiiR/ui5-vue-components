import type { VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent, Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export interface Ui5CustomListItemProps extends Ui5ListItemBaseProps {
  accDescription?: string | null
}

export type Ui5CustomListItemProperty = Exclude<keyof Ui5CustomListItemProps, 'id' | 'ariaLabelledBy'>

export interface Ui5CustomListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5CustomListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5CustomListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5CustomListItemProperty, value: string | number | boolean | null) => Ui5CustomListItemPublicApi
  getAccDescription: () => string
  setAccDescription: (value: string | null) => Ui5CustomListItemPublicApi
  getContent: () => VNodeChild[]
  setContent: (content: VNodeChild[]) => Ui5CustomListItemPublicApi
  addContent: (content: VNodeChild) => Ui5CustomListItemPublicApi
  insertContent: (content: VNodeChild, index: number) => Ui5CustomListItemPublicApi
  removeContent: (content: VNodeChild | number) => VNodeChild | null
  removeAllContent: () => VNodeChild[]
  destroyContent: () => Ui5CustomListItemPublicApi
  indexOfContent: (content: VNodeChild) => number
  getMode: () => ''
  getContentAnnouncement: () => string
}

export type Ui5CustomListItemEvent = Ui5ListItemBaseEvent<Ui5CustomListItemPublicApi>
export type Ui5CustomListItemActionNode = Ui5ListItemBaseActionNode
