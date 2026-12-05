import type { VNodeChild } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'

export type Ui5TabContainerBackgroundDesign
  = | 'Solid'
    | 'List'
    | 'Transparent'
    | 'Standard'
export interface Ui5TabContainerItem {
  id?: string
  name: string
  key?: string | null
  additionalText?: string
  icon?: string | null
  iconTooltip?: string | null
  modified?: boolean
  content?: VNodeChild
}
export interface Ui5TabContainerProps {
  id?: string
  items?: Ui5TabContainerItem[]
  selectedItem?: string | Ui5TabContainerItem | null
  showAddNewButton?: boolean
  backgroundDesign?: Ui5TabContainerBackgroundDesign
  visible?: boolean
}
export interface Ui5TabContainerEvent {
  type: string
  target: Ui5TabContainerPublicApi
  parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5TabContainerPublicApi
  getParameters: () => Readonly<Record<string, unknown>>
  /** itemSelect and itemClose allow preventDefault (SAPUI5 allowPreventDefault). */
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export interface Ui5TabContainerPublicApi extends Ui5ControlStyleClassApi<Ui5TabContainerPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getItems: () => Ui5TabContainerItem[]
  addItem: (item: Ui5TabContainerItem) => Ui5TabContainerPublicApi
  insertItem: (
    item: Ui5TabContainerItem,
    index: number,
  ) => Ui5TabContainerPublicApi
  removeItem: (
    item: Ui5TabContainerItem | number | string,
  ) => Ui5TabContainerItem | null
  removeAllItems: () => Ui5TabContainerItem[]
  destroyItems: () => Ui5TabContainerPublicApi
  getSelectedItem: () => Ui5TabContainerItem | null
  setSelectedItem: (
    item: Ui5TabContainerItem | string | null,
  ) => Ui5TabContainerPublicApi
  getShowAddNewButton: () => boolean
  setShowAddNewButton: (value: boolean) => Ui5TabContainerPublicApi
  getBackgroundDesign: () => Ui5TabContainerBackgroundDesign
  setBackgroundDesign: (
    value: Ui5TabContainerBackgroundDesign,
  ) => Ui5TabContainerPublicApi
}
