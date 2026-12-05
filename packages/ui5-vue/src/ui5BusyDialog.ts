import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5BusyDialogTitleAlignment = 'Auto' | 'Start' | 'Center'
export type Ui5BusyDialogAssociationValue = string | { getId: () => string }

export interface Ui5BusyDialogProps {
  id?: string
  visible?: boolean
  text?: string
  title?: string
  customIcon?: string
  customIconRotationSpeed?: number
  customIconDensityAware?: boolean
  customIconWidth?: string
  customIconHeight?: string
  cancelButtonText?: string
  showCancelButton?: boolean
  titleAlignment?: Ui5BusyDialogTitleAlignment
  ariaLabelledBy?: Ui5BusyDialogAssociationValue[]
  tooltip?: string | null
}

export interface Ui5BusyDialogCloseEvent {
  readonly type: 'close'
  readonly target: Ui5BusyDialogPublicApi
  readonly parameters: Readonly<{ cancelPressed: boolean }>
  getId: () => 'close'
  getSource: () => Ui5BusyDialogPublicApi
  getParameter: (name: 'cancelPressed') => boolean | undefined
  getParameters: () => Readonly<{ cancelPressed: boolean }>
}

export interface Ui5BusyDialogPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5BusyDialogPublicApi
  getText: () => string
  setText: (value: string) => Ui5BusyDialogPublicApi
  getTitle: () => string
  setTitle: (value: string) => Ui5BusyDialogPublicApi
  getCustomIcon: () => string
  setCustomIcon: (value: string) => Ui5BusyDialogPublicApi
  getCustomIconRotationSpeed: () => number
  setCustomIconRotationSpeed: (value: number) => Ui5BusyDialogPublicApi
  getCustomIconDensityAware: () => boolean
  setCustomIconDensityAware: (value: boolean) => Ui5BusyDialogPublicApi
  getCustomIconWidth: () => string
  setCustomIconWidth: (value: string) => Ui5BusyDialogPublicApi
  getCustomIconHeight: () => string
  setCustomIconHeight: (value: string) => Ui5BusyDialogPublicApi
  getCancelButtonText: () => string
  setCancelButtonText: (value: string) => Ui5BusyDialogPublicApi
  getShowCancelButton: () => boolean
  setShowCancelButton: (value: boolean) => Ui5BusyDialogPublicApi
  getTitleAlignment: () => Ui5BusyDialogTitleAlignment
  setTitleAlignment: (value: Ui5BusyDialogTitleAlignment) => Ui5BusyDialogPublicApi
  getTooltip: () => string | null
  setTooltip: (value: string | null) => Ui5BusyDialogPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5BusyDialogAssociationValue) => Ui5BusyDialogPublicApi
  removeAriaLabelledBy: (value: number | string | Ui5BusyDialogAssociationValue) => string | null
  removeAllAriaLabelledBy: () => string[]
  getProperty: (name: keyof Ui5BusyDialogProps) => unknown
  setProperty: (name: keyof Ui5BusyDialogProps, value: unknown) => Ui5BusyDialogPublicApi
  open: () => Ui5BusyDialogPublicApi
  close: (isClosedFromUserInteraction?: boolean) => Ui5BusyDialogPublicApi
  addStyleClass: (name: string) => Ui5BusyDialogPublicApi
  removeStyleClass: (name: string) => Ui5BusyDialogPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5BusyDialogPublicApi
}
