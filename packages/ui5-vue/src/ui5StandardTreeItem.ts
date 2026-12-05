import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import type { Ui5TreeItemBaseProps, Ui5TreeItemBasePublicApi } from './ui5TreeItemBase'

export interface Ui5StandardTreeItemProps extends Ui5TreeItemBaseProps {
  title?: string
  icon?: string | null
}

export type Ui5StandardTreeItemProperty = Exclude<keyof Ui5StandardTreeItemProps, 'id' | 'ariaLabelledBy' | 'treeContext'>

export interface Ui5StandardTreeItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5StandardTreeItemPublicApi>, Ui5TreeItemBasePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getTitle: () => string
  setTitle: (value: string) => Ui5StandardTreeItemPublicApi
  getIcon: () => string
  setIcon: (value: string | null) => Ui5StandardTreeItemPublicApi
  getContentAnnouncement: () => string
}
