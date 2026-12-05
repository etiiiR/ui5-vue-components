import type { VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import type { Ui5TreeItemBaseProps, Ui5TreeItemBasePublicApi } from './ui5TreeItemBase'

export interface Ui5CustomTreeItemProps extends Ui5TreeItemBaseProps {
  content?: VNodeChild[]
}

export type Ui5CustomTreeItemProperty = Exclude<keyof Ui5CustomTreeItemProps, 'id' | 'ariaLabelledBy' | 'treeContext' | 'level' | 'leaf' | 'expanded' | 'content'>

export interface Ui5CustomTreeItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5CustomTreeItemPublicApi>, Ui5TreeItemBasePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5CustomTreeItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5CustomTreeItemProperty, value: string | number | boolean | null) => Ui5CustomTreeItemPublicApi
  getContent: () => VNodeChild[]
  setContent: (content: VNodeChild[]) => Ui5CustomTreeItemPublicApi
  addContent: (content: VNodeChild) => Ui5CustomTreeItemPublicApi
  insertContent: (content: VNodeChild, index: number) => Ui5CustomTreeItemPublicApi
  removeContent: (content: VNodeChild | number) => VNodeChild | null
  removeAllContent: () => VNodeChild[]
  destroyContent: () => Ui5CustomTreeItemPublicApi
  indexOfContent: (content: VNodeChild) => number
  getContentAnnouncement: () => string
}
