import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Slot } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ColumnTextAlign = 'Begin' | 'Center' | 'End' | 'Left' | 'Right' | 'Initial'
export type Ui5ColumnVerticalAlign = 'Inherit' | 'Top' | 'Middle' | 'Bottom'
export type Ui5ColumnSortOrder = 'None' | 'Ascending' | 'Descending'
export type Ui5ColumnPopinDisplay = 'Block' | 'Inline' | 'WithoutHeader'
export type Ui5ColumnImportance = 'None' | 'Low' | 'Medium' | 'High'
export type Ui5ColumnParent = { isA?: (name: string) => boolean, indexOfColumn?: (column: unknown) => number, getHiddenInPopin?: () => Ui5ColumnImportance[], getDependents?: () => unknown[], findElements?: (recursive?: boolean, condition?: (element: unknown) => boolean) => unknown[], getId?: () => string, _getMediaContainerWidth?: () => number | undefined, onColumnPress?: (column: unknown) => unknown, updateInvisibleText?: (text: string) => unknown, removeInvisibleTextAssociation?: (element: Element | null) => unknown, _removeChild?: (child: unknown, aggregationName: string) => unknown, onColumnResize?: (column: unknown) => unknown, bOutput?: boolean, invalidate?: (origin?: unknown) => unknown } | null
export interface Ui5ColumnEventLike {
  isMarked?: () => boolean
  srcControl?: unknown
  which?: number
  preventDefault?: () => void
}

export interface Ui5ColumnEvent {
  readonly type: string
  readonly target: Ui5ColumnPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5ColumnPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export type Ui5ColumnEventHandler = (event: Ui5ColumnEvent, data?: unknown) => unknown
export interface Ui5ColumnEventDelegate { [eventName: string]: unknown }
export interface Ui5ColumnHeaderMenu {
  getId: () => string
  openBy: (anchor: unknown) => unknown
}

export interface Ui5ColumnProps {
  id?: string
  width?: string | null
  hAlign?: Ui5ColumnTextAlign
  vAlign?: Ui5ColumnVerticalAlign
  styleClass?: string | null
  visible?: boolean
  minScreenWidth?: string | null
  demandPopin?: boolean
  popinHAlign?: Ui5ColumnTextAlign
  popinDisplay?: Ui5ColumnPopinDisplay
  mergeDuplicates?: boolean
  mergeFunctionName?: string
  sortIndicator?: Ui5ColumnSortOrder
  importance?: Ui5ColumnImportance
  autoPopinWidth?: number
  tooltip?: Ui5ElementTooltip
  headerMenu?: string | Ui5ColumnHeaderMenu | null
  fieldHelpDisplay?: string | { getId: () => string } | null
  header?: unknown
  footer?: unknown
}

export type Ui5ColumnProperty = Exclude<keyof Ui5ColumnProps, 'id' | 'header' | 'footer' | 'headerMenu' | 'fieldHelpDisplay' | 'tooltip'>
export type Ui5ColumnAggregation = 'header' | 'footer' | '_action' | 'tooltip' | 'layoutData' | 'customData' | 'dependents' | 'dragDropConfig'
export type Ui5ColumnAssociation = 'headerMenu' | 'fieldHelpDisplay'

export type Ui5ColumnPropertyMethods = {
  [K in Ui5ColumnProperty as `get${Capitalize<K & string>}`]: () => NonNullable<Ui5ColumnProps[K]>
} & {
  [K in Ui5ColumnProperty as `set${Capitalize<K & string>}`]: (value: NonNullable<Ui5ColumnProps[K]> | null) => Ui5ColumnPublicApi
}

export interface Ui5ColumnPublicApi extends Ui5ColumnPropertyMethods {
  /** Vue integration: header/footer slots consumed by the responsive table renderer. */
  getHeaderSlot?(): Slot | undefined
  getFooterSlot?(): Slot | undefined
  getId: () => string
  getInterface: () => Ui5ColumnPublicApi
  isDestroyed: () => boolean
  invalidate: (origin?: unknown) => void
  destroy: (suppressInvalidate?: boolean) => void
  applySettings: (settings: Record<string, unknown>) => Ui5ColumnPublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => unknown
  isFocusable: () => boolean
  focus: (focusInfo?: { preventScroll?: boolean, targetInfo?: unknown }) => void
  getOriginInfo: (propertyName: string) => { source: string, locale: string } | null
  findAggregatedObjects: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (element: unknown) => boolean) => unknown[]
  attachEvent: {
    (eventId: string, handler: Ui5ColumnEventHandler, listener?: unknown): Ui5ColumnPublicApi
    (eventId: string, data: unknown, handler: Ui5ColumnEventHandler, listener?: unknown): Ui5ColumnPublicApi
  }
  attachEventOnce: Ui5ColumnPublicApi['attachEvent']
  detachEvent: (eventId: string, handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5ColumnPublicApi | boolean
  hasListeners: (eventId: string) => boolean
  addEventDelegate: (delegate: Ui5ColumnEventDelegate, listener?: unknown) => Ui5ColumnPublicApi
  removeEventDelegate: (delegate: Ui5ColumnEventDelegate) => Ui5ColumnPublicApi
  attachFormatError: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  detachFormatError: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5ColumnPublicApi
  attachParseError: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  detachParseError: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5ColumnPublicApi
  attachValidationError: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  detachValidationError: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5ColumnPublicApi
  attachValidationSuccess: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  detachValidationSuccess: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5ColumnPublicApi
  attachModelContextChange: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  detachModelContextChange: (handler: Ui5ColumnEventHandler, listener?: unknown) => Ui5ColumnPublicApi
  fireModelContextChange: (parameters?: Record<string, unknown>) => Ui5ColumnPublicApi
  getDomRef: (suffix?: string) => HTMLElement | null
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5ColumnPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  prop: ((name: string) => unknown) & ((name: string, value: unknown) => unknown)
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ColumnPublicApi
  destroyLayoutData: () => Ui5ColumnPublicApi
  destroyTooltip: () => Ui5ColumnPublicApi
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5ColumnPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5ColumnPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5ColumnPublicApi
  data: (() => Record<string, unknown>) & ((key: string) => unknown | null) & ((values: Record<string, unknown> | null) => Ui5ColumnPublicApi) & ((key: string, value: unknown, writeToDom?: boolean) => Ui5ColumnPublicApi)
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5ColumnPublicApi
  insertDependent: (value: unknown, index: number) => Ui5ColumnPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5ColumnPublicApi
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5ColumnPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5ColumnPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  bindProperty: (propertyName: string, bindingInfo: Ui5BindingInput) => Ui5ColumnPublicApi
  unbindProperty: (propertyName: string, suppressReset?: boolean) => Ui5ColumnPublicApi
  bindAggregation: (aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5ColumnPublicApi
  unbindAggregation: (aggregationName: string, suppressReset?: boolean) => Ui5ColumnPublicApi
  getBinding: (propertyName: string) => Ui5BindingHandle | undefined
  getBindingInfo: (propertyName: string) => Ui5BindingInfo | undefined
  isBound: (propertyName?: string) => boolean
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5ColumnPublicApi
  unbindObject: (modelName?: string) => Ui5ColumnPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindContext: (bindingInfo: Ui5BindingInput) => Ui5ColumnPublicApi
  unbindContext: (modelName?: string) => Ui5ColumnPublicApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5ColumnPublicApi
  unbindElement: (modelName?: string) => Ui5ColumnPublicApi
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getParent: () => Ui5ColumnParent
  setParent: (parent: Ui5ColumnParent, aggregationName?: string) => Ui5ColumnPublicApi
  _removeChild: (child: unknown, aggregationName: string) => Ui5ColumnPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ColumnProperty) => unknown
  setProperty: (name: Ui5ColumnProperty, value: unknown) => Ui5ColumnPublicApi
  getAggregation: (name: Ui5ColumnAggregation) => unknown
  setAggregation: (name: Ui5ColumnAggregation, value: unknown) => Ui5ColumnPublicApi
  destroyAggregation: (name: Ui5ColumnAggregation) => Ui5ColumnPublicApi
  addAggregation: (name: Ui5ColumnAggregation, value: unknown, suppressInvalidate?: boolean) => Ui5ColumnPublicApi
  insertAggregation: (name: Ui5ColumnAggregation, value: unknown, index: number, suppressInvalidate?: boolean) => Ui5ColumnPublicApi
  indexOfAggregation: (name: Ui5ColumnAggregation, value: unknown) => number
  removeAggregation: (name: Ui5ColumnAggregation, value: unknown | number, suppressInvalidate?: boolean) => unknown | null
  removeAllAggregation: (name: Ui5ColumnAggregation, suppressInvalidate?: boolean) => unknown[]
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5ColumnPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5ColumnPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5ColumnPublicApi
  getAssociation: (name: Ui5ColumnAssociation, defaultForCreation?: null) => string | null
  setAssociation: (name: Ui5ColumnAssociation, value: string | { getId: () => string, openBy?: (anchor: unknown) => void } | null, suppressInvalidate?: boolean) => Ui5ColumnPublicApi
  getHeader: () => unknown
  setHeader: (value: unknown) => Ui5ColumnPublicApi
  destroyHeader: () => Ui5ColumnPublicApi
  getFooter: () => unknown
  setFooter: (value: unknown) => Ui5ColumnPublicApi
  destroyFooter: () => Ui5ColumnPublicApi
  getHeaderMenu: () => string | null
  setHeaderMenu: (value: string | Ui5ColumnHeaderMenu | null) => Ui5ColumnPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: string | { getId: () => string } | null) => Ui5ColumnPublicApi
  getTable: () => Exclude<Ui5ColumnParent, null> | undefined
  getHeaderMenuInstance: () => unknown | null
  getAccessibilityDescription: (lessDetails?: boolean) => string
  onfocusin: () => void
  onfocusout: () => void
  informTable: (event: string, first?: unknown, second?: unknown) => void
  getIndex: () => number
  setIndex: (index: number) => void
  getOrder: () => number
  setOrder: (order: number) => void
  getFieldHelpInfo: () => { label: string }
  getCssAlign: (align?: Ui5ColumnTextAlign | '') => 'left' | 'center' | 'right' | ''
  getInitialOrder: () => number
  setInitialOrder: (order: number) => void
  setForcedColumn: (forced: boolean) => void
  setMinScreenWidth: (width: string | null) => Ui5ColumnPublicApi
  getCalculatedMinScreenWidth: () => number
  isHidden: () => boolean
  isPopin: () => boolean
  setLastValue: (value: unknown) => Ui5ColumnPublicApi
  clearLastValue: () => Ui5ColumnPublicApi
  getLastValue: () => unknown
  onItemsRemoved: () => void
  onTableRendering: () => void
  ontouchstart: (event: Ui5ColumnEventLike) => void
  ontap: (event: Ui5ColumnEventLike) => void
  onsapspace: (event: Ui5ColumnEventLike) => void
  onkeyup: (event: Ui5ColumnEventLike) => void
  onsapenter: (event: Ui5ColumnEventLike) => void
  oncontextmenu: (event: Ui5ColumnEventLike) => void
}
