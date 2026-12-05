import type { VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps, Ui5ListItemTextDirection } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export type Ui5InputListItemContentSize = 'L' | 'S'

export interface Ui5InputListItemProps extends Ui5ListItemBaseProps {
  label?: string | null
  labelTextDirection?: Ui5ListItemTextDirection
  contentSize?: Ui5InputListItemContentSize
  tooltip?: string | null
}

export type Ui5InputListItemProperty = Exclude<keyof Ui5InputListItemProps, 'id' | 'ariaLabelledBy'>

export interface Ui5InputListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5InputListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5InputListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5InputListItemProperty, value: string | number | boolean | null) => Ui5InputListItemPublicApi
  getLabel: () => string | null
  setLabel: (value: string | null) => Ui5InputListItemPublicApi
  getLabelTextDirection: () => Ui5ListItemTextDirection
  setLabelTextDirection: (value: Ui5ListItemTextDirection) => Ui5InputListItemPublicApi
  getContentSize: () => Ui5InputListItemContentSize
  setContentSize: (value: Ui5InputListItemContentSize) => Ui5InputListItemPublicApi
  getTooltip: () => string | null
  setTooltip: (value: string | null) => Ui5InputListItemPublicApi
  getContent: () => VNode[]
  addContent: (node: VNode) => Ui5InputListItemPublicApi
  insertContent: (node: VNode, index: number) => Ui5InputListItemPublicApi
  removeContent: (node: VNode | number | string) => VNode | null
  removeAllContent: () => VNode[]
  destroyContent: () => Ui5InputListItemPublicApi
  getContentAnnouncement: () => string
}
