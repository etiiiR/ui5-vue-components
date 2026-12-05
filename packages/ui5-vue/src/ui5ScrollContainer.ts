import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

/** Mirrors the pinned OpenUI5 `Device.os.ios` classification used by ScrollEnablement. */
export function isUi5IOSDevice(userAgent: string, platform: string): boolean {
  const hasIOSUserAgent = ['(iPhone;', '(iPad;', '(iPod;'].some(marker => userAgent.includes(marker))
  const normalizedPlatform = platform.toLowerCase()
  return hasIOSUserAgent || normalizedPlatform === 'iphone' || normalizedPlatform === 'ipad' || normalizedPlatform === 'ipod'
}

export interface Ui5ScrollContainerProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  width?: string
  height?: string
  horizontal?: boolean
  vertical?: boolean
  focusable?: boolean
  content?: unknown[]
  tooltip?: Ui5ElementTooltip
  layoutData?: object | null
  fieldGroupIds?: string[]
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
}

export type Ui5ScrollContainerProperty = 'visible' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'width' | 'height' | 'horizontal' | 'vertical' | 'focusable' | 'fieldGroupIds'
export type Ui5ScrollContainerElement = HTMLElement | { getDomRef: () => HTMLElement | null }

export interface Ui5ScrollContainerPublicApi extends Ui5ControlStyleClassApi<Ui5ScrollContainerPublicApi> {
  getId: () => string
  getIdForLabel: () => string
  getInterface: () => Ui5ScrollContainerPublicApi
  isDestroyed: () => boolean
  destroy: (suppressInvalidate?: boolean) => void
  getDomRef: () => HTMLElement | null
  focus: (options?: FocusOptions) => void
  isFocusable: () => boolean
  allowTextSelection: (allow: boolean) => Ui5ScrollContainerPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ScrollContainerPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5ScrollContainerPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5ScrollContainerPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5ScrollContainerPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5ScrollContainerPublicApi
  getProperty: (name: Ui5ScrollContainerProperty) => boolean | string | number | string[] | Ui5BusyIndicatorSize
  setProperty: (name: Ui5ScrollContainerProperty, value: boolean | string | number | string[] | Ui5BusyIndicatorSize | null) => Ui5ScrollContainerPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getParent: () => unknown | null
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5ScrollContainerPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5ScrollContainerPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5ScrollContainerPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5ScrollContainerPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (key: string, value: unknown, writeToDom?: boolean): Ui5ScrollContainerPublicApi
    (data: Record<string, unknown> | null): Ui5ScrollContainerPublicApi
  }
  attachValidateFieldGroup: ((handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown) => Ui5ScrollContainerPublicApi)
    & ((data: unknown, handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown) => Ui5ScrollContainerPublicApi)
  detachValidateFieldGroup: (handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown) => Ui5ScrollContainerPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5ScrollContainerPublicApi
  triggerValidateFieldGroup: (ids: string[]) => Ui5ScrollContainerPublicApi
  attachBrowserEvent: (eventType: string, handler: Ui5ScrollContainerBrowserEventHandler, listener?: unknown) => Ui5ScrollContainerPublicApi
  detachBrowserEvent: (eventType: string, handler: Ui5ScrollContainerBrowserEventHandler, listener?: unknown) => Ui5ScrollContainerPublicApi
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5ScrollContainerPublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5ScrollContainerPublicApi
  getWidth: () => string
  setWidth: (value: string | null) => Ui5ScrollContainerPublicApi
  getHeight: () => string
  setHeight: (value: string | null) => Ui5ScrollContainerPublicApi
  getHorizontal: () => boolean
  setHorizontal: (value: boolean) => Ui5ScrollContainerPublicApi
  getVertical: () => boolean
  setVertical: (value: boolean) => Ui5ScrollContainerPublicApi
  getFocusable: () => boolean
  setFocusable: (value: boolean) => Ui5ScrollContainerPublicApi
  getContent: () => unknown[]
  setContent: (value: unknown[]) => Ui5ScrollContainerPublicApi
  addContent: (value: unknown) => Ui5ScrollContainerPublicApi
  insertContent: (value: unknown, index: number) => Ui5ScrollContainerPublicApi
  indexOfContent: (value: unknown) => number
  removeContent: (value: unknown | number | string) => unknown | null
  removeAllContent: () => unknown[]
  destroyContent: () => Ui5ScrollContainerPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5ScrollContainerPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5ScrollContainerPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ScrollContainerPublicApi
  destroyLayoutData: () => Ui5ScrollContainerPublicApi
  getAggregation: (name: 'content' | 'tooltip' | 'layoutData' | 'customData') => unknown
  setAggregation: (name: 'content' | 'tooltip' | 'layoutData' | 'customData', value: unknown) => Ui5ScrollContainerPublicApi
  destroyAggregation: (name: 'content' | 'tooltip' | 'layoutData' | 'customData') => Ui5ScrollContainerPublicApi
  scrollTo: (x: number, y: number, time?: number) => Ui5ScrollContainerPublicApi
  scrollToElement: (element: Ui5ScrollContainerElement, time?: number) => Ui5ScrollContainerPublicApi
  attachEvent: {
    (eventId: string, handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown): Ui5ScrollContainerPublicApi
    (eventId: string, data: unknown, handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown): Ui5ScrollContainerPublicApi
  }
  attachEventOnce: Ui5ScrollContainerPublicApi['attachEvent']
  detachEvent: (eventId: string, handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown) => Ui5ScrollContainerPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5ScrollContainerPublicApi | boolean
  hasListeners: (eventId: string) => boolean
  attachFormatError: Ui5ScrollContainerPublicApi['attachEvent']
  detachFormatError: Ui5ScrollContainerPublicApi['detachEvent']
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5ScrollContainerPublicApi
  attachParseError: Ui5ScrollContainerPublicApi['attachEvent']
  detachParseError: Ui5ScrollContainerPublicApi['detachEvent']
  fireParseError: (parameters?: Record<string, unknown>) => Ui5ScrollContainerPublicApi
  attachValidationError: Ui5ScrollContainerPublicApi['attachEvent']
  detachValidationError: Ui5ScrollContainerPublicApi['detachEvent']
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5ScrollContainerPublicApi
  attachValidationSuccess: Ui5ScrollContainerPublicApi['attachEvent']
  detachValidationSuccess: Ui5ScrollContainerPublicApi['detachEvent']
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5ScrollContainerPublicApi
  attachModelContextChange: Ui5ScrollContainerPublicApi['attachEvent']
  detachModelContextChange: Ui5ScrollContainerPublicApi['detachEvent']
  fireModelContextChange: (parameters?: Record<string, unknown>) => Ui5ScrollContainerPublicApi
}

export type Ui5ScrollContainerBrowserEventHandler = (this: unknown, event: Event) => unknown

export interface Ui5ScrollContainerManagedEvent {
  readonly type: string
  readonly target: Ui5ScrollContainerPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5ScrollContainerPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5ScrollContainerManagedEventHandler = (event: Ui5ScrollContainerManagedEvent, data?: unknown) => unknown
