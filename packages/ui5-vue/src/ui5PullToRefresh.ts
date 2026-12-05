import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5PullToRefreshProps {
  id?: string
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  description?: string | null
  showIcon?: boolean
  customIcon?: string | null
  iconDensityAware?: boolean
  visible?: boolean
  tooltip?: Ui5ElementTooltip
  touchMode?: boolean
  controls?: string
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  fieldGroupIds?: string[]
}

export interface Ui5PullToRefreshEventBase {
  readonly type: string
  readonly target: Ui5PullToRefreshPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  readonly defaultPrevented: boolean
  preventDefault: () => void
  cancelBubble: () => void
  getId: () => string
  getSource: () => Ui5PullToRefreshPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
}

export interface Ui5PullToRefreshEvent extends Ui5PullToRefreshEventBase {
  readonly type: 'refresh'
  getId: () => 'refresh'
}

export interface Ui5PullToRefreshValidateFieldGroupEvent extends Ui5PullToRefreshEventBase {
  readonly type: 'validateFieldGroup'
  readonly parameters: Readonly<{ fieldGroupIds: string[] }>
  getId: () => 'validateFieldGroup'
  getParameter: {
    (name: 'fieldGroupIds'): string[] | undefined
    (name: string): unknown
  }
  getParameters: () => Readonly<{ fieldGroupIds: string[] }>
}

export type Ui5PullToRefreshValidateFieldGroupEventHandler = (event: Ui5PullToRefreshValidateFieldGroupEvent, data?: unknown) => unknown

export type Ui5PullToRefreshEventHandler<TListener = unknown> = (this: TListener, event: Ui5PullToRefreshEvent, data?: unknown) => unknown
export type Ui5PullToRefreshGenericEventHandler<TListener = unknown> = (this: TListener, event: Ui5PullToRefreshEventBase, data?: unknown) => unknown
export type Ui5PullToRefreshBrowserEventHandler<TListener = unknown> = (this: TListener, event: Event) => unknown
export type Ui5PullToRefreshAttachManagedObjectEvent = ((handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi) & ((data: unknown, handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi)
export type Ui5PullToRefreshAttachRefresh = ((handler: Ui5PullToRefreshEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi) & ((data: unknown, handler: Ui5PullToRefreshEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi)
export type Ui5PullToRefreshEventHandlerArgs<TListener = unknown> = [handler: Ui5PullToRefreshGenericEventHandler<TListener>, listener?: TListener] | [data: unknown, handler: Ui5PullToRefreshGenericEventHandler<TListener>, listener?: TListener]

export type Ui5PullToRefreshProperty = Exclude<keyof Ui5PullToRefreshProps, 'id' | 'touchMode' | 'controls' | 'tooltip' | 'customData'>

export interface Ui5PullToRefreshPublicApi {
  getId: () => string
  getIdForLabel: () => string
  getParent: () => unknown | null
  getDomRef: () => HTMLElement | null
  getInterface: () => Ui5PullToRefreshPublicApi
  isDestroyed: () => boolean
  getFocusDomRef: () => HTMLElement | null
  isFocusable: () => boolean
  getAccessibilityInfo: () => { role: 'button', description: string, focusable: boolean, enabled: boolean, type: 'Pull To Refresh' }
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  attachEvent: <TListener = unknown>(eventId: string, ...args: Ui5PullToRefreshEventHandlerArgs<TListener>) => Ui5PullToRefreshPublicApi
  attachEventOnce: <TListener = unknown>(eventId: string, ...args: Ui5PullToRefreshEventHandlerArgs<TListener>) => Ui5PullToRefreshPublicApi
  detachEvent: <TListener = unknown>(eventId: string, handler: Ui5PullToRefreshGenericEventHandler<TListener>, listener?: TListener) => Ui5PullToRefreshPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5PullToRefreshPublicApi | boolean
  hasListeners: (eventId: string) => boolean
  attachBrowserEvent: <TListener = unknown>(eventType: string, handler: Ui5PullToRefreshBrowserEventHandler<TListener>, listener?: TListener) => Ui5PullToRefreshPublicApi
  detachBrowserEvent: <TListener = unknown>(eventType: string, handler: Ui5PullToRefreshBrowserEventHandler<TListener>, listener?: TListener) => Ui5PullToRefreshPublicApi
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5PullToRefreshPublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5PullToRefreshPublicApi
  attachFormatError: Ui5PullToRefreshAttachManagedObjectEvent
  detachFormatError: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5PullToRefreshPublicApi
  attachParseError: Ui5PullToRefreshAttachManagedObjectEvent
  detachParseError: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5PullToRefreshPublicApi
  attachValidationError: Ui5PullToRefreshAttachManagedObjectEvent
  detachValidationError: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5PullToRefreshPublicApi
  attachValidationSuccess: Ui5PullToRefreshAttachManagedObjectEvent
  detachValidationSuccess: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5PullToRefreshPublicApi
  attachModelContextChange: Ui5PullToRefreshAttachManagedObjectEvent
  detachModelContextChange: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi
  fireModelContextChange: () => Ui5PullToRefreshPublicApi
  addStyleClass: (styleClass: string | null | undefined) => Ui5PullToRefreshPublicApi
  removeStyleClass: (styleClass: string | null | undefined) => Ui5PullToRefreshPublicApi
  toggleStyleClass: (styleClass: string | null | undefined, add?: boolean) => Ui5PullToRefreshPublicApi
  hasStyleClass: (styleClass: string | null | undefined) => boolean
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5PullToRefreshPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5PullToRefreshPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5PullToRefreshPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (values: Record<string, unknown> | null): Ui5PullToRefreshPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5PullToRefreshPublicApi
  }
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5PullToRefreshPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5PullToRefreshPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  getProperty: (name: Ui5PullToRefreshProperty) => string | number | boolean | string[] | null
  setProperty: (name: Ui5PullToRefreshProperty, value: string | number | boolean | string[] | null) => Ui5PullToRefreshPublicApi
  getBusy: () => boolean
  isBusy: () => boolean
  setBusy: (value: boolean) => Ui5PullToRefreshPublicApi
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5PullToRefreshPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5PullToRefreshPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5PullToRefreshPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  getControlsByFieldGroupId: (value?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: (value?: string | string[]) => Ui5FieldGroupControlHandle[]
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5PullToRefreshPublicApi
  fireValidateFieldGroup: (fieldGroupIds: string[]) => Ui5PullToRefreshPublicApi
  attachValidateFieldGroup: ((handler: Ui5PullToRefreshValidateFieldGroupEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi) & ((data: unknown, handler: Ui5PullToRefreshValidateFieldGroupEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi)
  detachValidateFieldGroup: (handler: Ui5PullToRefreshValidateFieldGroupEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi
  getDescription: () => string | null
  setDescription: (value: string | null) => Ui5PullToRefreshPublicApi
  getShowIcon: () => boolean
  setShowIcon: (value: boolean) => Ui5PullToRefreshPublicApi
  getCustomIcon: () => string | null
  setCustomIcon: (value: string | null) => Ui5PullToRefreshPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5PullToRefreshPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5PullToRefreshPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5PullToRefreshPublicApi
  getAggregation: (name: 'tooltip' | 'customData') => Ui5ElementTooltip | Ui5CustomData[]
  setAggregation: (name: 'tooltip' | 'customData', value: Ui5ElementTooltip | Array<Ui5CustomData | Ui5CustomDataSettings>) => Ui5PullToRefreshPublicApi
  destroyAggregation: (name: 'tooltip' | 'customData') => Ui5PullToRefreshPublicApi
  destroyTooltip: () => Ui5PullToRefreshPublicApi
  hide: () => void
  allowTextSelection: (allow: boolean) => Ui5PullToRefreshPublicApi
  focus: (options?: FocusOptions & { targetInfo?: unknown }) => void
  fireRefresh: () => Ui5PullToRefreshPublicApi
  attachRefresh: Ui5PullToRefreshAttachRefresh
  detachRefresh: (handler: Ui5PullToRefreshEventHandler, listener?: unknown) => Ui5PullToRefreshPublicApi
}
