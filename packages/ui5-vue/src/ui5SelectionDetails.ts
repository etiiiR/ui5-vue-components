import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5SelectionDetailsLine {
  label: string
  value?: unknown
  displayValue?: string | null
  unit?: string | null
  lineMarker?: string | null
}

export interface Ui5SelectionDetailsItem {
  id: string
  title?: string
  enableNav?: boolean
  lines?: Ui5SelectionDetailsLine[]
  actions?: Ui5SelectionDetailsAction[]
}

export interface Ui5SelectionDetailsAction {
  id: string
  text: string
  icon?: string
  enabled?: boolean
}

export interface Ui5SelectionDetailsProps {
  id?: string
  items?: Ui5SelectionDetailsItem[]
  actions?: Ui5SelectionDetailsAction[]
  actionGroups?: Ui5SelectionDetailsAction[]
  wrapLabels?: boolean
  buttonText?: string
}

export interface Ui5SelectionDetailsSelectionListener {
  attachEvent: (eventId: string, handler: (event: Ui5SelectionDetailsSelectionEvent) => void, listener?: unknown) => unknown
  detachEvent: (eventId: string, handler: (event: Ui5SelectionDetailsSelectionEvent) => void, listener?: unknown) => unknown
}

export interface Ui5SelectionDetailsSelectionEvent {
  getParameter?: (name: string) => unknown
  getParameters?: () => Record<string, unknown>
  parameters?: Record<string, unknown>
}

export interface Ui5SelectionDetailsSelectionData {
  displayData?: unknown[]
  data?: unknown[]
  context?: unknown
  shapeString?: string
}

export type Ui5SelectionDetailsItemFactory = (displayData?: unknown[], data?: unknown[], context?: unknown, factoryData?: unknown, shapeString?: string) => Ui5SelectionDetailsItem | null | undefined

export interface Ui5SelectionDetailsEvent<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly type: string
  readonly target: Ui5SelectionDetailsPublicApi
  readonly parameters: Readonly<T>
  getId: () => string
  getSource: () => Ui5SelectionDetailsPublicApi
  getParameter: (name: keyof T) => T[keyof T] | undefined
  getParameters: () => Readonly<T>
}

export interface Ui5SelectionDetailsPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  isOpen: () => boolean
  isEnabled: () => boolean
  open: () => Ui5SelectionDetailsPublicApi
  close: () => Ui5SelectionDetailsPublicApi
  navTo: (title: string, content?: unknown) => Ui5SelectionDetailsPublicApi
  getWrapLabels: () => boolean
  setWrapLabels: (value: boolean) => Ui5SelectionDetailsPublicApi
  getItems: () => Ui5SelectionDetailsItem[]
  addItem: (item: Ui5SelectionDetailsItem) => Ui5SelectionDetailsPublicApi
  removeItem: (item: Ui5SelectionDetailsItem | number) => Ui5SelectionDetailsItem | null
  removeAllItems: () => Ui5SelectionDetailsItem[]
  insertItem: (item: Ui5SelectionDetailsItem, index: number) => Ui5SelectionDetailsPublicApi
  getActions: () => Ui5SelectionDetailsAction[]
  indexOfAction: (action: Ui5SelectionDetailsAction) => number
  addAction: (action: Ui5SelectionDetailsAction) => Ui5SelectionDetailsPublicApi
  insertAction: (action: Ui5SelectionDetailsAction, index: number) => Ui5SelectionDetailsPublicApi
  removeAction: (action: Ui5SelectionDetailsAction | number) => Ui5SelectionDetailsAction | null
  removeAllActions: () => Ui5SelectionDetailsAction[]
  destroyActions: () => Ui5SelectionDetailsPublicApi
  setPopoverModal: (modal: boolean) => Ui5SelectionDetailsPublicApi
  attachSelectionHandler: (eventId: string, listener: Ui5SelectionDetailsSelectionListener) => Ui5SelectionDetailsPublicApi
  detachSelectionHandler: () => Ui5SelectionDetailsPublicApi
  registerSelectionDetailsItemFactory: (dataOrFactory: unknown | Ui5SelectionDetailsItemFactory, factory?: Ui5SelectionDetailsItemFactory) => Ui5SelectionDetailsPublicApi
}
