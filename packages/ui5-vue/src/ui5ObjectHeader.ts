import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { Component, VNode } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5FieldGroupControlHandle } from './ui5InputBase'

export type Ui5ObjectHeaderBackgroundDesign = 'Solid' | 'Translucent' | 'Transparent'
export type Ui5ObjectHeaderPictureShape = 'Square' | 'Circle'
export type Ui5ObjectHeaderTitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
export type Ui5ObjectHeaderTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ObjectHeaderNumberState = 'None' | 'Success' | 'Warning' | 'Error' | 'Information'

export interface Ui5ObjectHeaderAttribute { text: string, active?: boolean, href?: string | null, target?: string | null, visible?: boolean }
export interface Ui5ObjectHeaderStatus { text: string, state?: Ui5ObjectHeaderNumberState, icon?: string | null, tooltip?: string | null, visible?: boolean }
export interface Ui5ObjectHeaderAdditionalNumber { number: string, unit?: string | null, state?: Ui5ObjectHeaderNumberState, emphasized?: boolean, visible?: boolean }
export interface Ui5ObjectHeaderMarker { type: string, text?: string, visible?: boolean }
export interface Ui5ObjectHeaderProps {
  id?: string
  tooltip?: Ui5ElementTooltip
  ariaDescribedBy?: Array<string | { getId: () => string }>
  ariaLabelledBy?: Array<string | { getId: () => string }>
  title?: string | null
  number?: string | null
  numberUnit?: string | null
  intro?: string | null
  introActive?: boolean | null
  titleActive?: boolean | null
  icon?: string | null
  iconActive?: boolean | null
  iconAlt?: string | null
  iconTooltip?: string | null
  iconDensityAware?: boolean
  imageShape?: Ui5ObjectHeaderPictureShape
  markFavorite?: boolean
  markFlagged?: boolean
  showMarkers?: boolean
  showTitleSelector?: boolean
  numberState?: Ui5ObjectHeaderNumberState
  condensed?: boolean
  backgroundDesign?: Ui5ObjectHeaderBackgroundDesign
  responsive?: boolean
  fullScreenOptimized?: boolean
  titleHref?: string | null
  titleTarget?: string | null
  introHref?: string | null
  introTarget?: string | null
  titleTextDirection?: Ui5ObjectHeaderTextDirection
  introTextDirection?: Ui5ObjectHeaderTextDirection
  numberTextDirection?: Ui5ObjectHeaderTextDirection
  titleSelectorTooltip?: string
  titleLevel?: Ui5ObjectHeaderTitleLevel
  attributes?: Ui5ObjectHeaderAttribute[]
  statuses?: Ui5ObjectHeaderStatus[]
  additionalNumbers?: Ui5ObjectHeaderAdditionalNumber[]
  markers?: Ui5ObjectHeaderMarker[]
  headerContainer?: Component | null
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  fieldGroupIds?: string[]
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: object | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
  fieldHelpDisplay?: string | { getId: () => string } | null
}
export type Ui5ObjectHeaderPropertyName
  = | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds'
    | 'introActive' | 'titleActive'
    | 'icon' | 'iconActive' | 'iconAlt' | 'iconTooltip' | 'iconDensityAware' | 'imageShape'
    | 'markFavorite' | 'markFlagged' | 'showMarkers' | 'showTitleSelector' | 'numberState'
    | 'condensed' | 'backgroundDesign' | 'responsive' | 'fullScreenOptimized'
    | 'titleHref' | 'titleTarget' | 'introHref' | 'introTarget'
    | 'titleTextDirection' | 'introTextDirection' | 'numberTextDirection'
    | 'titleSelectorTooltip' | 'titleLevel' | 'visible'
export type Ui5ObjectHeaderPropertyApi = {
  [K in Ui5ObjectHeaderPropertyName as `get${Capitalize<K>}`]: () => NonNullable<Ui5ObjectHeaderProps[K]> | null
} & {
  [K in Ui5ObjectHeaderPropertyName as `set${Capitalize<K>}`]: (value: Ui5ObjectHeaderProps[K]) => Ui5ObjectHeaderPublicApi
}
export interface Ui5ObjectHeaderEvent {
  type: string
  target: Ui5ObjectHeaderPublicApi
  parameters: Readonly<{ domRef?: HTMLElement, fieldGroupIds?: readonly string[], [name: string]: unknown }>
  getId: () => string
  getSource: () => Ui5ObjectHeaderPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<{ domRef?: HTMLElement, fieldGroupIds?: readonly string[], [name: string]: unknown }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
  isPropagationStopped: () => boolean
}
export type Ui5ObjectHeaderEventHandler = (event: Ui5ObjectHeaderEvent, data?: unknown) => unknown
export interface Ui5ObjectHeaderPublicApi extends Ui5ControlStyleClassApi<Ui5ObjectHeaderPublicApi>, Ui5ObjectHeaderPropertyApi {
  getId: () => string
  getIdForLabel: () => string
  getInterface: () => Ui5ObjectHeaderPublicApi
  toString: () => string
  getParent: () => unknown | null
  setParent: (parent: unknown | null, aggregationName?: string, suppressInvalidate?: boolean) => Ui5ObjectHeaderPublicApi
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  focus: (options?: FocusOptions) => void
  isFocusable: () => boolean
  isDestroyStarted: () => boolean
  isDestroyed: () => boolean
  destroy: () => Ui5ObjectHeaderPublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  findAggregatedObjects: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: Ui5ObjectHeaderPublicApi['findAggregatedObjects']
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5ObjectHeaderPublicApi
  allowTextSelection: (allow: boolean) => Ui5ObjectHeaderPublicApi
  getControlsByFieldGroupId: (value?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: Ui5ObjectHeaderPublicApi['getControlsByFieldGroupId']
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getModel: (modelName?: string) => object | undefined
  setModel: (model: object | null | undefined, modelName?: string) => Ui5ObjectHeaderPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, object>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5ObjectHeaderPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  getOwnBindingContexts: () => ReadonlyMap<string, Ui5ModelBindingContext | null>
  bindProperty: (name: string, bindingInfo: Ui5BindingInput) => Ui5ObjectHeaderPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5ObjectHeaderPublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  isBound: (name?: string) => boolean
  data: (...args: unknown[]) => Record<string, unknown> | unknown | null | Ui5ObjectHeaderPublicApi
  prop: (name: string, ...values: unknown[]) => unknown
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5ObjectHeaderPublicApi
  getOriginInfo: (propertyName: string) => { source: string, locale: string } | null
  attachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5ObjectHeaderPublicApi
  detachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5ObjectHeaderPublicApi
  addEventDelegate: (delegate: Record<string, unknown>, listener?: unknown) => Ui5ObjectHeaderPublicApi
  removeEventDelegate: (delegate: Record<string, unknown>) => Ui5ObjectHeaderPublicApi
  attachEvent: (eventId: string, handlerOrData: Ui5ObjectHeaderEventHandler | unknown, handlerOrListener?: Ui5ObjectHeaderEventHandler | unknown, listener?: unknown) => Ui5ObjectHeaderPublicApi
  attachEventOnce: Ui5ObjectHeaderPublicApi['attachEvent']
  detachEvent: (eventId: string, handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5ObjectHeaderPublicApi | boolean
  bindAggregation: (name: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5ObjectHeaderPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5ObjectHeaderPublicApi
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5ObjectHeaderPublicApi
  unbindObject: (modelName?: string) => Ui5ObjectHeaderPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindContext: Ui5ObjectHeaderPublicApi['bindObject']
  unbindContext: Ui5ObjectHeaderPublicApi['unbindObject']
  bindElement: Ui5ObjectHeaderPublicApi['bindObject']
  unbindElement: Ui5ObjectHeaderPublicApi['unbindObject']
  getElementBinding: Ui5ObjectHeaderPublicApi['getObjectBinding']
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5ObjectHeaderPublicApi
  getNumber: () => string | null
  setNumber: (value: string | null) => Ui5ObjectHeaderPublicApi
  getNumberUnit: () => string | null
  setNumberUnit: (value: string | null) => Ui5ObjectHeaderPublicApi
  getIntro: () => string | null
  setIntro: (value: string | null) => Ui5ObjectHeaderPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5ObjectHeaderPublicApi
  getTooltip_AsString: () => string
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5ObjectHeaderPublicApi
  getAriaDescribedBy: () => Array<string | { getId: () => string }>
  setAriaDescribedBy: (value: Ui5ObjectHeaderProps['ariaDescribedBy']) => Ui5ObjectHeaderPublicApi
  addAriaDescribedBy: (value: string | { getId: () => string }) => Ui5ObjectHeaderPublicApi
  removeAriaDescribedBy: (value: string | { getId: () => string }) => Ui5ObjectHeaderPublicApi
  removeAllAriaDescribedBy: () => Ui5ObjectHeaderPublicApi
  getAriaLabelledBy: () => Array<string | { getId: () => string }>
  setAriaLabelledBy: (value: Ui5ObjectHeaderProps['ariaLabelledBy']) => Ui5ObjectHeaderPublicApi
  addAriaLabelledBy: (value: string | { getId: () => string }) => Ui5ObjectHeaderPublicApi
  removeAriaLabelledBy: (value: string | { getId: () => string }) => Ui5ObjectHeaderPublicApi
  removeAllAriaLabelledBy: () => Ui5ObjectHeaderPublicApi
  getProperty: (name: keyof Ui5ObjectHeaderProps) => unknown
  setProperty: (name: keyof Ui5ObjectHeaderProps, value: unknown) => Ui5ObjectHeaderPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5ObjectHeaderPublicApi
  destroyAggregation: (name: string) => Ui5ObjectHeaderPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5ObjectHeaderPublicApi
  isBusy: () => boolean
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5ObjectHeaderPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5ObjectHeaderPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5ObjectHeaderPublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5ObjectHeaderPublicApi
  destroyLayoutData: () => Ui5ObjectHeaderPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5ObjectHeaderProps['fieldHelpDisplay']) => Ui5ObjectHeaderPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5ObjectHeaderPublicApi
  insertDependent: (value: unknown, index: number) => Ui5ObjectHeaderPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5ObjectHeaderPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5ObjectHeaderPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5ObjectHeaderPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5ObjectHeaderPublicApi
  getFirstStatus: () => Ui5ObjectHeaderStatus | null
  setFirstStatus: (value: Ui5ObjectHeaderStatus | null) => Ui5ObjectHeaderPublicApi
  destroyFirstStatus: () => Ui5ObjectHeaderPublicApi
  getSecondStatus: () => Ui5ObjectHeaderStatus | null
  setSecondStatus: (value: Ui5ObjectHeaderStatus | null) => Ui5ObjectHeaderPublicApi
  destroySecondStatus: () => Ui5ObjectHeaderPublicApi
  getHeaderContainer: () => Component | null
  setHeaderContainer: (value: Component | null) => Ui5ObjectHeaderPublicApi
  destroyHeaderContainer: () => Ui5ObjectHeaderPublicApi
  getAttributes: () => Ui5ObjectHeaderAttribute[]
  addAttribute: (item: Ui5ObjectHeaderAttribute) => Ui5ObjectHeaderPublicApi
  insertAttribute: (item: Ui5ObjectHeaderAttribute, index: number) => Ui5ObjectHeaderPublicApi
  indexOfAttribute: (item: Ui5ObjectHeaderAttribute) => number
  removeAttribute: (item: Ui5ObjectHeaderAttribute | number) => Ui5ObjectHeaderAttribute | null
  removeAllAttributes: () => Ui5ObjectHeaderAttribute[]
  destroyAttributes: () => Ui5ObjectHeaderPublicApi
  getStatuses: () => Ui5ObjectHeaderStatus[]
  addStatus: (item: Ui5ObjectHeaderStatus) => Ui5ObjectHeaderPublicApi
  insertStatus: (item: Ui5ObjectHeaderStatus, index: number) => Ui5ObjectHeaderPublicApi
  indexOfStatus: (item: Ui5ObjectHeaderStatus) => number
  removeStatus: (item: Ui5ObjectHeaderStatus | number) => Ui5ObjectHeaderStatus | null
  removeAllStatuses: () => Ui5ObjectHeaderStatus[]
  destroyStatuses: () => Ui5ObjectHeaderPublicApi
  getAdditionalNumbers: () => Ui5ObjectHeaderAdditionalNumber[]
  addAdditionalNumber: (item: Ui5ObjectHeaderAdditionalNumber) => Ui5ObjectHeaderPublicApi
  insertAdditionalNumber: (item: Ui5ObjectHeaderAdditionalNumber, index: number) => Ui5ObjectHeaderPublicApi
  indexOfAdditionalNumber: (item: Ui5ObjectHeaderAdditionalNumber) => number
  removeAdditionalNumber: (item: Ui5ObjectHeaderAdditionalNumber | number) => Ui5ObjectHeaderAdditionalNumber | null
  removeAllAdditionalNumbers: () => Ui5ObjectHeaderAdditionalNumber[]
  destroyAdditionalNumbers: () => Ui5ObjectHeaderPublicApi
  getMarkers: () => Ui5ObjectHeaderMarker[]
  addMarker: (item: Ui5ObjectHeaderMarker) => Ui5ObjectHeaderPublicApi
  insertMarker: (item: Ui5ObjectHeaderMarker, index: number) => Ui5ObjectHeaderPublicApi
  indexOfMarker: (item: Ui5ObjectHeaderMarker) => number
  removeMarker: (item: Ui5ObjectHeaderMarker | number) => Ui5ObjectHeaderMarker | null
  removeAllMarkers: () => Ui5ObjectHeaderMarker[]
  destroyMarkers: () => Ui5ObjectHeaderPublicApi
  attachTitlePress: ((handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi) & ((data: unknown, handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi)
  detachTitlePress: (handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi
  fireTitlePress: (parameters?: Partial<Ui5ObjectHeaderEvent['parameters']>) => Ui5ObjectHeaderPublicApi
  attachIntroPress: ((handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi) & ((data: unknown, handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi)
  detachIntroPress: (handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi
  fireIntroPress: (parameters?: Partial<Ui5ObjectHeaderEvent['parameters']>) => Ui5ObjectHeaderPublicApi
  attachIconPress: ((handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi) & ((data: unknown, handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi)
  detachIconPress: (handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi
  fireIconPress: (parameters?: Partial<Ui5ObjectHeaderEvent['parameters']>) => Ui5ObjectHeaderPublicApi
  attachTitleSelectorPress: ((handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi) & ((data: unknown, handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi)
  detachTitleSelectorPress: (handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi
  fireTitleSelectorPress: (parameters?: Partial<Ui5ObjectHeaderEvent['parameters']>) => Ui5ObjectHeaderPublicApi
  attachValidationSuccess: Ui5ObjectHeaderGenericAttach
  detachValidationSuccess: Ui5ObjectHeaderGenericDetach
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5ObjectHeaderPublicApi
  attachValidationError: Ui5ObjectHeaderGenericAttach
  detachValidationError: Ui5ObjectHeaderGenericDetach
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5ObjectHeaderPublicApi
  attachParseError: Ui5ObjectHeaderGenericAttach
  detachParseError: Ui5ObjectHeaderGenericDetach
  fireParseError: (parameters?: Record<string, unknown>) => Ui5ObjectHeaderPublicApi
  attachFormatError: Ui5ObjectHeaderGenericAttach
  detachFormatError: Ui5ObjectHeaderGenericDetach
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5ObjectHeaderPublicApi
  attachValidateFieldGroup: Ui5ObjectHeaderGenericAttach
  detachValidateFieldGroup: Ui5ObjectHeaderGenericDetach
  attachModelContextChange: Ui5ObjectHeaderGenericAttach
  detachModelContextChange: Ui5ObjectHeaderGenericDetach
}

/** ManagedObject#attach<Event>: `(handler, listener?)` or `(data, handler, listener?)`. */
type Ui5ObjectHeaderGenericHandler = (this: unknown, event: unknown, data?: unknown) => unknown
type Ui5ObjectHeaderGenericAttach = ((handler: Ui5ObjectHeaderGenericHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi) & ((data: unknown, handler: Ui5ObjectHeaderGenericHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi)
type Ui5ObjectHeaderGenericDetach = (handler: Ui5ObjectHeaderGenericHandler, listener?: unknown) => Ui5ObjectHeaderPublicApi
