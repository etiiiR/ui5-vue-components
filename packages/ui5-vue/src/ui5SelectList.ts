import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5SelectListItem {
  id: string
  key?: string
  text: string
  additionalText?: string
  /** sap.ui.core.ListItem#icon */
  icon?: string
  textDirection?: 'Inherit' | 'LTR' | 'RTL'
  tooltip?: string
  enabled?: boolean
  visible?: boolean
  /** `Separator` maps to sap.ui.core.SeparatorItem; with a text it renders as a group header. */
  type?: 'Active' | 'Inactive' | 'Navigation' | 'Separator'
  [key: string]: unknown
}
export type Ui5SelectListKeyboardNavigationMode = 'Delimited' | 'None'
export interface Ui5SelectListProps {
  id?: string
  enabled?: boolean
  width?: string
  maxWidth?: string
  selectedKey?: string
  selectedItemId?: string
  selectedItem?: string | Ui5SelectListItem | null
  showSecondaryValues?: boolean
  keyboardNavigationMode?: Ui5SelectListKeyboardNavigationMode
  hideDisabledItems?: boolean
  /** SAP hidden `_columnRatio`, e.g. `3:2`. */
  columnRatio?: string | null
  /** SAP hidden `_tabIndex`; empty renders no tabindex on the list. */
  tabIndex?: string
  items?: Ui5SelectListItem[]
  ariaLabelledBy?: string[]
}
export interface Ui5SelectListEvent {
  type: 'selectionChange' | 'itemPress'
  target: Ui5SelectListPublicApi
  parameters: Readonly<{ selectedItem?: Ui5SelectListItem | null, item?: Ui5SelectListItem }>
  getId: () => string
  getSource: () => Ui5SelectListPublicApi
  getParameters: () => Ui5SelectListEvent['parameters']
}
export interface Ui5SelectListPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getItems: () => Ui5SelectListItem[]
  addItem: (item: Ui5SelectListItem) => Ui5SelectListPublicApi
  insertItem: (item: Ui5SelectListItem, index: number) => Ui5SelectListPublicApi
  removeItem: (item: Ui5SelectListItem | string | number) => Ui5SelectListItem | null
  removeAllItems: () => Ui5SelectListItem[]
  destroyItems: () => Ui5SelectListPublicApi
  indexOfItem: (item: Ui5SelectListItem | string) => number
  getSelectedItem: () => Ui5SelectListItem | null
  setSelectedItem: (item: Ui5SelectListItem | string | null) => Ui5SelectListPublicApi
  setSelectedItemId: (id: string) => Ui5SelectListPublicApi
  setSelectedKey: (key: string) => Ui5SelectListPublicApi
  getSelectedKey: () => string
  getSelectedItemId: () => string
  setSelection: (item: Ui5SelectListItem | string | null) => Ui5SelectListPublicApi
  clearSelection: () => Ui5SelectListPublicApi
  isItemSelected: (item: Ui5SelectListItem) => boolean
  getItemByKey: (key: string) => Ui5SelectListItem | null
  getItemByText: (text: string) => Ui5SelectListItem | null
  findItem: (property: string, value: unknown) => Ui5SelectListItem | null
  getItemAt: (index: number) => Ui5SelectListItem | null
  getFirstItem: () => Ui5SelectListItem | null
  getLastItem: () => Ui5SelectListItem | null
  getEnabledItems: (items?: Ui5SelectListItem[]) => Ui5SelectListItem[]
  getVisibleItems: () => Ui5SelectListItem[]
  getSelectableItems: () => Ui5SelectListItem[]
  findFirstEnabledItem: (items?: Ui5SelectListItem[]) => Ui5SelectListItem | null
  findLastEnabledItem: (items?: Ui5SelectListItem[]) => Ui5SelectListItem | null
  getDefaultSelectedItem: () => null
  getForceSelection: () => boolean
  isSelectionSynchronized: () => boolean
  synchronizeSelection: () => void
  setNoDataText: (text?: string) => void
  focus: () => Ui5SelectListPublicApi
}
