import type { Ui5DialogEvent } from './ui5Dialog'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListEvent, Ui5ListItem } from './ui5List'
import type { Ui5SearchFieldSearchEvent } from './ui5SearchField'
import type { Ui5SelectDialogBaseEvent, Ui5SelectDialogBasePublicApi, Ui5SelectDialogInitialFocus } from './ui5SelectDialogBase'

export type Ui5SelectDialogTitleAlignment = 'Auto' | 'Start' | 'Center'

export interface Ui5SelectDialogProps {
  externalSearch?: boolean
  id?: string
  open?: boolean
  initialFocus?: Ui5SelectDialogInitialFocus
  title?: string | null
  noDataText?: string | null
  multiSelect?: boolean
  growingThreshold?: number | null
  growing?: boolean
  contentWidth?: string | null
  rememberSelections?: boolean
  contentHeight?: string | null
  showClearButton?: boolean
  confirmButtonText?: string | null
  draggable?: boolean
  resizable?: boolean
  titleAlignment?: Ui5SelectDialogTitleAlignment
  searchPlaceholder?: string | null
  items?: Ui5ListItem[]
  selectedKeys?: string[]
}

export interface Ui5SelectDialogEvent<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly type: 'confirm' | 'search' | 'liveChange' | 'cancel' | 'selectionChange' | 'updateStarted' | 'updateFinished'
  readonly target: Ui5SelectDialogPublicApi
  readonly parameters: Readonly<T>
  getId: () => Ui5SelectDialogEvent['type']
  getSource: () => Ui5SelectDialogPublicApi
  getParameter: (name: keyof T) => T[keyof T] | undefined
  getParameters: () => Readonly<T>
}

export interface Ui5SelectDialogPublicApi extends Ui5SelectDialogBasePublicApi {
  getDomRef: () => HTMLElement | null
  getOpen: () => boolean
  isOpen: () => boolean
  open: (searchValue?: string) => Ui5SelectDialogPublicApi
  close: () => Ui5SelectDialogPublicApi
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5SelectDialogPublicApi
  getMultiSelect: () => boolean
  setMultiSelect: (value: boolean) => Ui5SelectDialogPublicApi
  getNoDataText: () => string | null
  setNoDataText: (value: string | null) => Ui5SelectDialogPublicApi
  getGrowingThreshold: () => number | null
  setGrowingThreshold: (value: number | null) => Ui5SelectDialogPublicApi
  getGrowing: () => boolean
  setGrowing: (value: boolean) => Ui5SelectDialogPublicApi
  getRememberSelections: () => boolean
  setRememberSelections: (value: boolean) => Ui5SelectDialogPublicApi
  getShowClearButton: () => boolean
  setShowClearButton: (value: boolean) => Ui5SelectDialogPublicApi
  getConfirmButtonText: () => string | null
  setConfirmButtonText: (value: string | null) => Ui5SelectDialogPublicApi
  getDraggable: () => boolean
  setDraggable: (value: boolean) => Ui5SelectDialogPublicApi
  getResizable: () => boolean
  setResizable: (value: boolean) => Ui5SelectDialogPublicApi
  getTitleAlignment: () => Ui5SelectDialogTitleAlignment
  setTitleAlignment: (value: Ui5SelectDialogTitleAlignment) => Ui5SelectDialogPublicApi
  getSearchPlaceholder: () => string | null
  setSearchPlaceholder: (value: string | null) => Ui5SelectDialogPublicApi
  getProperty: (name: keyof Ui5SelectDialogProps) => unknown
  setProperty: (name: keyof Ui5SelectDialogProps, value: unknown) => Ui5SelectDialogPublicApi
  getItems: () => Ui5ListItem[]
  addItem: (item: Ui5ListItem) => Ui5SelectDialogPublicApi
  insertItem: (item: Ui5ListItem, index: number) => Ui5SelectDialogPublicApi
  removeItem: (item: Ui5ListItem | number) => Ui5ListItem | null
  removeAllItems: () => Ui5ListItem[]
  getSelectedItem: () => Ui5ListItem | null
  getSelectedItems: () => Ui5ListItem[]
  clearSelection: () => Ui5SelectDialogPublicApi
  getContentWidth: () => string | null
  setContentWidth: (value: string | null) => Ui5SelectDialogPublicApi
  getContentHeight: () => string | null
  setContentHeight: (value: string | null) => Ui5SelectDialogPublicApi
  getSelectedKeys: () => string[]
  setSelectedKeys: (keys: string[]) => Ui5SelectDialogPublicApi
  fireConfirm: (parameters: { selectedItem: Ui5ListItem | null, selectedItems: Ui5ListItem[], selectedContexts?: unknown[] }) => Ui5SelectDialogPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
}

export type Ui5SelectDialogListEvent = Ui5ListEvent
export type Ui5SelectDialogSearchEvent = Ui5SearchFieldSearchEvent
export type Ui5SelectDialogBaseEventType = Ui5SelectDialogBaseEvent
export type Ui5SelectDialogDialogEvent = Ui5DialogEvent
