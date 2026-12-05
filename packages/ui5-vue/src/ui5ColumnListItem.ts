import type { VNodeChild } from 'vue'
import type { Ui5ColumnVerticalAlign } from './ui5Column'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent, Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export interface Ui5ColumnListItemProps extends Ui5ListItemBaseProps {
  vAlign?: Ui5ColumnVerticalAlign
}

export type Ui5ColumnListItemProperty = Exclude<keyof Ui5ColumnListItemProps, 'id' | 'ariaLabelledBy'>

export interface Ui5ColumnListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5ColumnListItemPublicApi>, Ui5ControlStyleClassApi<Ui5ColumnListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLTableRowElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ColumnListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5ColumnListItemProperty, value: string | number | boolean | null) => Ui5ColumnListItemPublicApi
  getVAlign: () => Ui5ColumnVerticalAlign
  setVAlign: (value: Ui5ColumnVerticalAlign) => Ui5ColumnListItemPublicApi
  getCells: () => VNodeChild[]
  setCells: (cells: VNodeChild[]) => Ui5ColumnListItemPublicApi
  addCell: (cell: VNodeChild) => Ui5ColumnListItemPublicApi
  insertCell: (cell: VNodeChild, index: number) => Ui5ColumnListItemPublicApi
  removeCell: (cell: VNodeChild | number) => VNodeChild | null
  removeAllCells: () => VNodeChild[]
  destroyCells: () => Ui5ColumnListItemPublicApi
  indexOfCell: (cell: VNodeChild) => number
  getMode: () => string
}

export type Ui5ColumnListItemEvent = Ui5ListItemBaseEvent<Ui5ColumnListItemPublicApi>
export type Ui5ColumnListItemActionNode = Ui5ListItemBaseActionNode
