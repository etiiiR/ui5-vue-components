import type { JsonListFilter, JsonListSorter, JsonModel, JsonModelContext, JsonTreeBinding, JsonTreeBindingParameters } from '@ui5-vue/core/models/jsonModel'
import type { VNode } from 'vue'
import type { Ui5BindingHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListBaseEventHandler, Ui5ListBaseProps, Ui5ListBasePublicApi, Ui5ListMode } from './ui5ListBase'

import type { Ui5StandardTreeItemPublicApi } from './ui5StandardTreeItem'

export interface Ui5TreeProps<T extends object = Record<string, unknown>> extends Omit<Ui5ListBaseProps, 'items' | 'model' | 'itemsPath' | 'selectedKeys'> {
  id?: string
  model?: JsonModel<T>
  path?: string
  arrayNames?: string[]
  titlePath?: string
  iconPath?: string
  numberOfExpandedLevels?: number
  mode?: Ui5ListMode
  includeItemInSelection?: boolean
  selectedPaths?: string[]
  visible?: boolean
  noDataText?: string | null
}

export interface Ui5TreeBindingInfo<T extends object = Record<string, unknown>> {
  path: string
  model?: string
  parameters?: JsonTreeBindingParameters
  filters?: JsonListFilter | JsonListFilter[]
  sorters?: JsonListSorter | JsonListSorter[]
  template?: VNode
  factory?: (id: string, context: JsonModelContext<T>) => VNode
}

type TreeEventHandler<T extends object> = (event: Ui5TreeEvent<T>, data?: unknown) => void
interface AttachTreeEvent<T extends object> {
  (handler: TreeEventHandler<T>, listener?: unknown): Ui5TreePublicApi<T>
  (data: unknown, handler: TreeEventHandler<T>, listener?: unknown): Ui5TreePublicApi<T>
}

export interface Ui5TreeEvent<T extends object = Record<string, unknown>> {
  type: 'toggleOpenState'
  target: Ui5TreePublicApi<T>
  parameters: { itemIndex: number, itemContext: JsonModelContext<T>, expanded: boolean }
  getId: () => string
  getSource: () => Ui5TreePublicApi<T>
  getParameters: () => Ui5TreeEvent<T>['parameters']
}

export interface Ui5TreeSelectionChangeEvent<T extends object = Record<string, unknown>> {
  type: 'selectionChange'
  target: Ui5TreePublicApi<T>
  parameters: { itemContext: JsonModelContext<T>, selected: boolean, selectedPaths: string[] }
  getId: () => 'selectionChange'
  getSource: () => Ui5TreePublicApi<T>
  getParameters: () => Ui5TreeSelectionChangeEvent<T>['parameters']
}

type TreeOverrides
  = | 'getBinding' | 'bindItems' | 'setSelectedItem' | 'indexOfItem'
    | 'getItems' | 'addItem' | 'insertItem' | 'removeItem' | 'removeAllItems'
    | 'attachEvent' | 'attachEventOnce' | 'data'

type TreeListApi<T extends object> = {
  [K in Exclude<keyof Ui5ListBasePublicApi, TreeOverrides>]:
  K extends `attach${string}`
    ? K extends 'attachBrowserEvent'
      ? (...args: Parameters<Ui5ListBasePublicApi['attachBrowserEvent']>) => Ui5TreePublicApi<T>
      : {
          (handler: Ui5ListBaseEventHandler, listener?: unknown): Ui5TreePublicApi<T>
          (data: unknown, handler: Ui5ListBaseEventHandler, listener?: unknown): Ui5TreePublicApi<T>
        }
    : Ui5ListBasePublicApi[K] extends (...args: infer Args) => Ui5ListBasePublicApi
      ? (...args: Args) => Ui5TreePublicApi<T>
      : Ui5ListBasePublicApi[K]
}

interface AttachTreeNamedEvent<T extends object> {
  (name: string, handler: Ui5ListBaseEventHandler, listener?: unknown): Ui5TreePublicApi<T>
  (name: string, data: unknown, handler: Ui5ListBaseEventHandler, listener?: unknown): Ui5TreePublicApi<T>
}

export interface Ui5TreePublicApi<T extends object = Record<string, unknown>> extends TreeListApi<T> {
  attachEvent: AttachTreeNamedEvent<T>
  attachEventOnce: AttachTreeNamedEvent<T>
  data: Ui5ListBasePublicApi['data']
  getId: (suffix?: string) => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  getItems: () => Ui5StandardTreeItemPublicApi[]
  addItem: (node: VNode) => Ui5TreePublicApi<T>
  insertItem: (node: VNode, index: number) => Ui5TreePublicApi<T>
  removeItem: (item: VNode | Ui5StandardTreeItemPublicApi | number | string) => VNode | Ui5StandardTreeItemPublicApi | null
  removeAllItems: () => Array<VNode | Ui5StandardTreeItemPublicApi>
  getAccessbilityPosition: (item: Ui5StandardTreeItemPublicApi) => { posinset: number, setsize: number }
  getItemDomRefs: () => HTMLElement[]
  getItemControls: () => Ui5StandardTreeItemPublicApi[]
  indexOfItem: (item: Ui5StandardTreeItemPublicApi) => number
  getBinding: {
    (name: 'items'): JsonTreeBinding<T> | null
    (name: string): JsonTreeBinding<T> | Ui5BindingHandle | null | undefined
  }
  bindItems: (path: string | Ui5TreeBindingInfo<T>, parameters?: JsonTreeBindingParameters | VNode) => Ui5TreePublicApi<T>
  unbindItems: () => Ui5TreePublicApi<T>
  attachToggleOpenState: AttachTreeEvent<T>
  detachToggleOpenState: (handler: TreeEventHandler<T>, listener?: unknown) => Ui5TreePublicApi<T>
  fireToggleOpenState: (parameters: Ui5TreeEvent<T>['parameters']) => Ui5TreePublicApi<T>
  scrollToIndex: (index: number) => Promise<void>
  getSelectedItems: () => Ui5StandardTreeItemPublicApi[]
  getSelectedItem: () => Ui5StandardTreeItemPublicApi | null
  setSelectedItem: (item: Ui5StandardTreeItemPublicApi, selected?: boolean, fireEvent?: boolean) => Ui5TreePublicApi<T>
  setSelectedItemById: (id: string, selected?: boolean) => Ui5TreePublicApi<T>
  removeSelections: (all?: boolean, fireEvent?: boolean) => Ui5TreePublicApi<T>
  selectAll: (fireEvent?: boolean) => Ui5TreePublicApi<T>
  getDeepestLevel: () => number
  getMode: () => Ui5ListMode
  setMode: (mode: Ui5ListMode | null) => Ui5TreePublicApi<T>
  getIncludeItemInSelection: () => boolean
  setIncludeItemInSelection: (value: boolean) => Ui5TreePublicApi<T>
  getSelectedContextPaths: () => string[]
  getSelectedContexts: (all?: boolean) => JsonModelContext<T>[]
  setSelectedContextPaths: (paths?: string[]) => Ui5TreePublicApi<T>
  clearSelection: () => Ui5TreePublicApi<T>
  expandToLevel: (level: number) => Ui5TreePublicApi<T>
  collapseAll: () => Ui5TreePublicApi<T>
  expand: (index: number | number[]) => Ui5TreePublicApi<T>
  collapse: (index: number | number[]) => Ui5TreePublicApi<T>
}
