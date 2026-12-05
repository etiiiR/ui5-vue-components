import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5SelectDialogInitialFocus } from './ui5SelectDialogBase'

export interface Ui5TableSelectDialogColumn {
  key: string
  label: string
  width?: string
  align?: 'Begin' | 'Center' | 'End'
}

export type Ui5TableSelectDialogRow = Record<string, unknown> & { id?: string | number }

export interface Ui5TableSelectDialogProps {
  id?: string
  open?: boolean
  title?: string | null
  items?: Ui5TableSelectDialogRow[]
  columns?: Ui5TableSelectDialogColumn[]
  multiSelect?: boolean
  growing?: boolean
  growingThreshold?: number | null
  rememberSelections?: boolean
  showClearButton?: boolean
  confirmButtonText?: string | null
  draggable?: boolean
  resizable?: boolean
  titleAlignment?: 'Auto' | 'Start' | 'Center'
  selectedKeys?: string[]
  initialFocus?: Ui5SelectDialogInitialFocus
  noDataText?: string | null
  searchPlaceholder?: string | null
  contentWidth?: string | null
  contentHeight?: string | null
  /** TableSelectDialog#setBusy: busy state of the inner dialog; the search field is disabled meanwhile. */
  busy?: boolean
  /** TableSelectDialog#setBusyIndicatorDelay: forwarded to the inner dialog and table. */
  busyIndicatorDelay?: number
}

export interface Ui5TableSelectDialogEvent<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly type: 'confirm' | 'cancel' | 'search' | 'selectionChange'
  readonly target: Ui5TableSelectDialogPublicApi
  readonly parameters: Readonly<T>
  getId: () => Ui5TableSelectDialogEvent['type']
  getSource: () => Ui5TableSelectDialogPublicApi
  getParameter: (name: keyof T) => T[keyof T] | undefined
  getParameters: () => Readonly<T>
}

export interface Ui5TableSelectDialogPublicApi {
  getDomRef: () => HTMLElement | null
  getOpen: () => boolean
  isOpen: () => boolean
  open: () => Ui5TableSelectDialogPublicApi
  close: () => Ui5TableSelectDialogPublicApi
  confirm: () => Ui5TableSelectDialogPublicApi
  getSelectedKeys: () => string[]
  setSelectedKeys: (keys: string[]) => Ui5TableSelectDialogPublicApi
  getSelectedItems: () => Ui5TableSelectDialogRow[]
  updateDialogAriaDescribedBy: () => Ui5TableSelectDialogPublicApi
  getNoDataText: () => string
  setNoDataText: (value: string | null) => Ui5TableSelectDialogPublicApi
  getContentHeight: () => string
  setContentHeight: (value: string | null) => Ui5TableSelectDialogPublicApi
  clearSelection: () => Ui5TableSelectDialogPublicApi
  getRememberSelections: () => boolean
  setRememberSelections: (value: boolean) => Ui5TableSelectDialogPublicApi
  getShowClearButton: () => boolean
  setShowClearButton: (value: boolean) => Ui5TableSelectDialogPublicApi
  getGrowing: () => boolean
  setGrowing: (value: boolean) => Ui5TableSelectDialogPublicApi
  getGrowingThreshold: () => number | null
  setGrowingThreshold: (value: number | null) => Ui5TableSelectDialogPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5TableSelectDialogPublicApi
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5TableSelectDialogPublicApi
  getConfirmButtonText: () => string | null
  setConfirmButtonText: (value: string | null) => Ui5TableSelectDialogPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
}
