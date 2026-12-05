import type { Ui5ComboBoxBaseProps, Ui5ComboBoxBasePublicApi, Ui5ComboBoxItem } from './ui5ComboBoxBase'
import type { Ui5ControlEvent } from './ui5ControlBase'

export interface Ui5MultiComboBoxProps extends Omit<Ui5ComboBoxBaseProps, 'modelValue'> {
  modelValue?: string[]
  selectedKeys?: string[]
  selectedItems?: Array<Ui5ComboBoxItem | string>
  showSelectAll?: boolean
}

export interface Ui5MultiComboBoxSelectionChangeParameters {
  changedItem: Ui5ComboBoxItem | null
  changedItems: Ui5ComboBoxItem[]
  selected: boolean
  selectAll: boolean
}
export type Ui5MultiComboBoxEvent<T> = Omit<Ui5ControlEvent, 'getSource' | 'getParameters' | 'getParameter'> & {
  getSource: () => Ui5MultiComboBoxPublicApi
  getParameters: () => Readonly<T>
  getParameter: <K extends keyof T>(name: K) => T[K]
}
export type Ui5MultiComboBoxSelectionChangeEvent = Ui5MultiComboBoxEvent<Ui5MultiComboBoxSelectionChangeParameters>
export type Ui5MultiComboBoxSelectionFinishEvent = Ui5MultiComboBoxEvent<{ selectedItems: Ui5ComboBoxItem[] }>
type SelectionChangeHandler = (event: Ui5MultiComboBoxSelectionChangeEvent, data?: unknown) => unknown
type SelectionFinishHandler = (event: Ui5MultiComboBoxSelectionFinishEvent, data?: unknown) => unknown

export interface Ui5MultiComboBoxPublicApi extends Omit<Ui5ComboBoxBasePublicApi, 'open' | 'focus' | 'getFormObservingProperties'> {
  attachSelectionChange: ((handler: SelectionChangeHandler, listener?: unknown) => Ui5MultiComboBoxPublicApi) & ((data: unknown, handler: SelectionChangeHandler, listener?: unknown) => Ui5MultiComboBoxPublicApi)
  detachSelectionChange: (handler: SelectionChangeHandler, listener?: unknown) => Ui5MultiComboBoxPublicApi
  fireSelectionChange: (parameters: Ui5MultiComboBoxSelectionChangeParameters) => Ui5MultiComboBoxPublicApi
  attachSelectionFinish: ((handler: SelectionFinishHandler, listener?: unknown) => Ui5MultiComboBoxPublicApi) & ((data: unknown, handler: SelectionFinishHandler, listener?: unknown) => Ui5MultiComboBoxPublicApi)
  detachSelectionFinish: (handler: SelectionFinishHandler, listener?: unknown) => Ui5MultiComboBoxPublicApi
  fireSelectionFinish: (parameters: { selectedItems: Ui5ComboBoxItem[] }) => Ui5MultiComboBoxPublicApi
  getFormObservingProperties: () => ['value', 'selectedKeys']
  getShowSelectAll: () => boolean
  setShowSelectAll: (value: boolean) => Ui5MultiComboBoxPublicApi
  getId: () => string
  getDomRef: () => HTMLElement | null
  getSelectedKeys: () => string[]
  setSelectedKeys: (keys: string[] | null | undefined) => Ui5MultiComboBoxPublicApi
  addSelectedKeys: (keys: string[] | null | undefined) => Ui5MultiComboBoxPublicApi
  removeSelectedKeys: (keys: string[] | null | undefined) => Ui5ComboBoxItem[]
  getSelectedItems: () => Ui5ComboBoxItem[]
  setSelectedItems: (items: Array<Ui5ComboBoxItem | string> | null | undefined) => Ui5MultiComboBoxPublicApi
  addSelectedItem: (item: Ui5ComboBoxItem | string | null | undefined) => Ui5MultiComboBoxPublicApi
  removeSelectedItem: (item: Ui5ComboBoxItem | string | null | undefined) => Ui5ComboBoxItem | null
  removeAllSelectedItems: () => string[]
  isItemSelected: (item: Ui5ComboBoxItem | null | undefined) => boolean
  getItems: () => Ui5ComboBoxItem[]
  getItemByKey: (key: string) => Ui5ComboBoxItem | null
  getItemAt: (index: number) => Ui5ComboBoxItem | null
  getFirstItem: () => Ui5ComboBoxItem | null
  getLastItem: () => Ui5ComboBoxItem | null
  getEnabledItems: (items?: Ui5ComboBoxItem[]) => Ui5ComboBoxItem[]
  indexOfItem: (item: Ui5ComboBoxItem) => number
  addItem: (item: Ui5ComboBoxItem | null | undefined) => Ui5MultiComboBoxPublicApi
  insertItem: (item: Ui5ComboBoxItem | null | undefined, index: number) => Ui5MultiComboBoxPublicApi
  removeItem: (item: Ui5ComboBoxItem | string | number) => Ui5ComboBoxItem | null
  removeAllItems: () => Ui5ComboBoxItem[]
  destroyItems: () => Ui5MultiComboBoxPublicApi
  isOpen: () => boolean
  open: () => Ui5MultiComboBoxPublicApi
  close: () => Ui5MultiComboBoxPublicApi
  focus: () => void
}
