import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5EventDelegate } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5NumericContentDeviationIndicator = 'None' | 'Up' | 'Down'
export type Ui5NumericContentValueColor = 'Neutral' | 'Good' | 'Critical' | 'Error' | 'None'
export type Ui5NumericContentLoadState = 'Loading' | 'Loaded' | 'Failed' | 'Disabled'
export type Ui5NumericContentSize = 'Auto' | 'XS' | 'S' | 'M' | 'L' | 'Responsive'
export type Ui5NumericContentBusyIndicatorSize = 'Auto' | 'Large' | 'Medium' | 'Section' | 'Small'
export type Ui5NumericContentTooltip = Ui5ElementTooltip

export type Ui5NumericContentFieldHelpDisplay = string | { getId: () => string }

export interface Ui5NumericContentProps {
  id?: string
  animateTextChange?: boolean
  formatterValue?: boolean
  icon?: string | null
  iconDescription?: string | null
  indicator?: Ui5NumericContentDeviationIndicator
  nullifyValue?: boolean
  scale?: string | null
  size?: Ui5NumericContentSize
  truncateValueTo?: number | null
  value?: string | null
  valueColor?: Ui5NumericContentValueColor
  width?: string | null
  withMargin?: boolean
  state?: Ui5NumericContentLoadState
  adaptiveFontSize?: boolean
  tooltip?: Ui5NumericContentTooltip
  fieldHelpDisplay?: Ui5NumericContentFieldHelpDisplay | null
  visible?: boolean
  fieldGroupIds?: string[]
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5NumericContentBusyIndicatorSize
  customData?: Array<Ui5NumericContentCustomData | Ui5NumericContentCustomDataSettings>
  layoutData?: object | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
}

export type Ui5NumericContentPropertyName = Exclude<keyof Ui5NumericContentProps, 'id' | 'fieldHelpDisplay' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig'>

export interface Ui5NumericContentPressEvent {
  readonly type: 'press'
  readonly target: Ui5NumericContentPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press'
  getSource: () => Ui5NumericContentPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, never>>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5NumericContentPressHandler = (event: Ui5NumericContentPressEvent, data?: unknown) => unknown
export interface Ui5NumericContentManagedEvent {
  readonly type: string
  readonly target: Ui5NumericContentPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5NumericContentPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export type Ui5NumericContentManagedEventHandler = (event: Ui5NumericContentManagedEvent, data?: unknown) => unknown
export type Ui5NumericContentEventName = 'formatError' | 'parseError' | 'validationError' | 'validationSuccess' | 'modelContextChange' | 'validateFieldGroup'
export type Ui5NumericContentInheritedEventApi = {
  [Name in Ui5NumericContentEventName as `attach${Capitalize<Name>}`]: ((handler: Ui5NumericContentManagedEventHandler, listener?: unknown) => Ui5NumericContentPublicApi) & ((data: unknown, handler: Ui5NumericContentManagedEventHandler, listener?: unknown) => Ui5NumericContentPublicApi)
} & {
  [Name in Ui5NumericContentEventName as `detach${Capitalize<Name>}`]: (handler: Ui5NumericContentManagedEventHandler, listener?: unknown) => Ui5NumericContentPublicApi
} & {
  [Name in Ui5NumericContentEventName as `fire${Capitalize<Name>}`]: (parameters?: Record<string, unknown>) => Ui5NumericContentPublicApi
}

export interface Ui5NumericContentCustomData {
  getId?: () => string
  getKey: () => string
  setKey?: (key: string) => unknown
  getValue: () => unknown
  setValue: (value: unknown) => unknown
  getWriteToDom: () => boolean
  setWriteToDom?: (value: boolean) => unknown
  destroy?: () => unknown
}
export interface Ui5NumericContentCustomDataSettings {
  key: string
  value?: unknown
  writeToDom?: boolean
}

export interface Ui5NumericContentPublicApi extends Ui5ControlStyleClassApi<Ui5NumericContentPublicApi>, Ui5NumericContentInheritedEventApi {
  getId: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  getInterface: () => Ui5NumericContentPublicApi
  getOriginInfo: (propertyName: string) => unknown | null
  isDestroyed: () => boolean
  destroy: (suppressInvalidate?: boolean) => void
  isA: (name: string | string[]) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5NumericContentPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5NumericContentPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  toString: () => string
  focus: () => void
  isFocusable: () => boolean
  getIdForLabel: () => string
  getProperty: <Name extends Ui5NumericContentPropertyName>(name: Name) => Ui5NumericContentProps[Name]
  setProperty: <Name extends Ui5NumericContentPropertyName>(name: Name, value: Ui5NumericContentProps[Name]) => Ui5NumericContentPublicApi
  prop: {
    (name: string): unknown
    (name: string, value: unknown): Ui5NumericContentPublicApi | undefined
  }
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5NumericContentPublicApi
  bindProperty: (name: string, bindingInfo: Ui5BindingInput) => Ui5NumericContentPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5NumericContentPublicApi
  bindAggregation: (name: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5NumericContentPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5NumericContentPublicApi
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5NumericContentPublicApi
  unbindObject: (modelName?: string) => Ui5NumericContentPublicApi
  bindContext: (bindingInfo: Ui5BindingInput) => Ui5NumericContentPublicApi
  unbindContext: (modelName?: string) => Ui5NumericContentPublicApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5NumericContentPublicApi
  unbindElement: (modelName?: string) => Ui5NumericContentPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  isBound: (name?: string) => boolean
  attachEvent: ((eventId: string, handler: Ui5NumericContentManagedEventHandler, listener?: unknown) => Ui5NumericContentPublicApi) & ((eventId: string, data: unknown, handler: Ui5NumericContentManagedEventHandler, listener?: unknown) => Ui5NumericContentPublicApi)
  attachEventOnce: Ui5NumericContentPublicApi['attachEvent']
  detachEvent: (eventId: string, handler: Ui5NumericContentManagedEventHandler, listener?: unknown) => Ui5NumericContentPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5NumericContentPublicApi | boolean
  hasListeners: (eventId: string) => boolean
  getCustomData: () => Ui5NumericContentCustomData[]
  addCustomData: (value: Ui5NumericContentCustomData | Ui5NumericContentCustomDataSettings) => Ui5NumericContentPublicApi
  insertCustomData: (value: Ui5NumericContentCustomData | Ui5NumericContentCustomDataSettings, index: number) => Ui5NumericContentPublicApi
  indexOfCustomData: (value: Ui5NumericContentCustomData | string) => number
  removeCustomData: (value: Ui5NumericContentCustomData | string | number) => Ui5NumericContentCustomData | null
  removeAllCustomData: () => Ui5NumericContentCustomData[]
  destroyCustomData: () => Ui5NumericContentPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5NumericContentPublicApi
  insertDependent: (value: unknown, index: number) => Ui5NumericContentPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | string | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5NumericContentPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5NumericContentPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5NumericContentPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | string | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5NumericContentPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5NumericContentPublicApi
  destroyLayoutData: () => Ui5NumericContentPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5NumericContentFieldHelpDisplay | null) => Ui5NumericContentPublicApi
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5NumericContentPublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5NumericContentPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5NumericContentPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5NumericContentPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5NumericContentPublicApi
  getBusyIndicatorSize: () => Ui5NumericContentBusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5NumericContentBusyIndicatorSize) => Ui5NumericContentPublicApi
  allowTextSelection: (allow: boolean) => Ui5NumericContentPublicApi
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5NumericContentPublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: (Record<string, unknown> & { cloneChildren?: boolean, cloneBindings?: boolean }) | null) => import('vue').VNode
  attachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5NumericContentPublicApi
  detachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5NumericContentPublicApi
  data: (() => Record<string, unknown>) & ((key: string) => unknown | null) & ((values: Record<string, unknown> | null) => Ui5NumericContentPublicApi) & ((key: string, value: unknown, writeToDom?: boolean) => Ui5NumericContentPublicApi)
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (fieldGroupIds: string[]) => Ui5NumericContentPublicApi
  checkFieldGroupIds: (fieldGroupIds?: string | string[]) => boolean
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5NumericContentPublicApi
  getControlsByFieldGroupId: (fieldGroupIds?: string | string[]) => unknown[]
  getControlsByFieldGroup: (fieldGroupIds?: string | string[]) => unknown[]
  findAggregatedObjects: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (element: unknown) => boolean) => unknown[]
  getParent: () => unknown | null
  setParent: (parent: unknown | null, aggregationName?: string, suppressInvalidate?: boolean) => Ui5NumericContentPublicApi
  getTooltip: () => Ui5NumericContentTooltip
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5NumericContentTooltip) => Ui5NumericContentPublicApi
  destroyTooltip: () => Ui5NumericContentPublicApi
  getAltText: () => string
  getTooltip_AsString: () => string | Exclude<Ui5NumericContentTooltip, string | null>
  getAnimateTextChange: () => boolean
  setAnimateTextChange: (value: boolean) => Ui5NumericContentPublicApi
  getFormatterValue: () => boolean
  setFormatterValue: (value: boolean) => Ui5NumericContentPublicApi
  getIcon: () => string
  setIcon: (value: string | null) => Ui5NumericContentPublicApi
  getIconDescription: () => string
  setIconDescription: (value: string | null) => Ui5NumericContentPublicApi
  getIndicator: () => Ui5NumericContentDeviationIndicator
  setIndicator: (value: Ui5NumericContentDeviationIndicator) => Ui5NumericContentPublicApi
  getNullifyValue: () => boolean
  setNullifyValue: (value: boolean) => Ui5NumericContentPublicApi
  getScale: () => string
  setScale: (value: string | null) => Ui5NumericContentPublicApi
  getSize: () => Ui5NumericContentSize
  setSize: (value: Ui5NumericContentSize) => Ui5NumericContentPublicApi
  getTruncateValueTo: () => number
  setTruncateValueTo: (value: number | null) => Ui5NumericContentPublicApi
  getValue: () => string
  setValue: (value: string | null) => Ui5NumericContentPublicApi
  getValueColor: () => Ui5NumericContentValueColor
  setValueColor: (value: Ui5NumericContentValueColor) => Ui5NumericContentPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5NumericContentPublicApi
  getWithMargin: () => boolean
  setWithMargin: (value: boolean) => Ui5NumericContentPublicApi
  getState: () => Ui5NumericContentLoadState
  setState: (value: Ui5NumericContentLoadState) => Ui5NumericContentPublicApi
  getAdaptiveFontSize: () => boolean
  setAdaptiveFontSize: (value: boolean) => Ui5NumericContentPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5NumericContentPublicApi
  firePress: () => Ui5NumericContentPublicApi
  attachPress: ((handler: Ui5NumericContentPressHandler, listener?: unknown) => Ui5NumericContentPublicApi) & ((data: unknown, handler: Ui5NumericContentPressHandler, listener?: unknown) => Ui5NumericContentPublicApi)
  detachPress: (handler: Ui5NumericContentPressHandler, listener?: unknown) => Ui5NumericContentPublicApi
}
