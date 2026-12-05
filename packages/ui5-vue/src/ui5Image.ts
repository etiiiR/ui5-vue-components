import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ImageMode = 'Image' | 'Background' | 'InlineSvg'
export type Ui5ImageHasPopup = 'None' | 'Dialog' | 'Grid' | 'ListBox' | 'Menu' | 'Tree'
export type Ui5ImageAssociationValue = string | { getId: () => string }
export type Ui5ImageBrowserEventHandler = (this: unknown, event: Event) => unknown
export type Ui5ImageFocusInfo = FocusOptions & { targetInfo?: unknown }
export interface Ui5ImageDetailBox {
  open?: (event?: Ui5ImageEvent) => unknown
  destroy?: () => unknown
}
export interface Ui5ImageCloneOptions {
  cloneChildren?: boolean
  cloneBindings?: boolean
}

export interface Ui5ImageProps {
  id?: string
  visible?: boolean
  src?: string | null
  width?: string | null
  height?: string | null
  decorative?: boolean
  alt?: string | null
  tooltip?: string | null
  useMap?: string | null
  densityAware?: boolean
  activeSrc?: string | null
  mode?: Ui5ImageMode
  backgroundSize?: string
  backgroundPosition?: string
  backgroundRepeat?: string
  lazyLoading?: boolean
  fieldGroupIds?: string[]
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  ariaHasPopup?: Ui5ImageHasPopup
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
  ariaDetails?: string[]
  detailBox?: Ui5ImageDetailBox | null
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: object | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
  fieldHelpDisplay?: Ui5ImageAssociationValue | null
}

export interface Ui5ImageEvent {
  type: 'press' | 'tap' | 'load' | 'error'
  target: Ui5ImagePublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => string
  getIdForLabel: () => string
  getSource: () => Ui5ImagePublicApi
  getParameter: (name: string) => undefined
  getParameters: () => Record<string, never>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
}
export type Ui5ImageEventHandler = (event: Ui5ImageEvent, data?: unknown) => unknown
export interface Ui5ImageManagedEvent {
  type: string
  target: Ui5ImagePublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5ImagePublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Record<string, unknown>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
}
export type Ui5ImageManagedEventHandler = (event: Ui5ImageManagedEvent, data?: unknown) => unknown
export type Ui5ImageManagedObjectEventName = 'formatError' | 'parseError' | 'validationError' | 'validationSuccess' | 'modelContextChange' | 'validateFieldGroup'
export type Ui5ImageManagedObjectEventArgs = [handler: Ui5ImageManagedEventHandler, listener?: unknown] | [data: unknown, handler: Ui5ImageManagedEventHandler, listener?: unknown]
export type Ui5ImageAttachManagedObjectEvent = ((handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi) & ((data: unknown, handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi)

export interface Ui5ImagePublicApi {
  getId: () => string
  getParent: () => unknown | null
  findAggregatedObjects: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  destroy: () => Ui5ImagePublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: Ui5ImageCloneOptions) => unknown
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5ImagePublicApi
  prop: (name: string, value?: unknown) => unknown
  getControlsByFieldGroup: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5ImagePublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5ImagePublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5ImagePublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5ImagePublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5ImagePublicApi
  addStyleClass: (styleClass: string | null | undefined, suppressRerendering?: boolean) => Ui5ImagePublicApi
  removeStyleClass: (styleClass: string | null | undefined, suppressRerendering?: boolean) => Ui5ImagePublicApi
  toggleStyleClass: (styleClass: string | null | undefined, add?: boolean) => Ui5ImagePublicApi
  hasStyleClass: (styleClass: string | null | undefined) => boolean
  attachBrowserEvent: (eventType: string, handler: Ui5ImageBrowserEventHandler, listener?: unknown) => Ui5ImagePublicApi
  detachBrowserEvent: (eventType: string, handler: Ui5ImageBrowserEventHandler, listener?: unknown) => Ui5ImagePublicApi
  hasListeners: (eventId: string) => boolean
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5ImagePublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5ImagePublicApi
  triggerValidateFieldGroup: (ids: string[]) => Ui5ImagePublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5ImagePublicApi
  attachValidateFieldGroup: Ui5ImageAttachManagedObjectEvent
  detachValidateFieldGroup: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi
  getOriginInfo: (propertyName: string) => { source: string, locale: string } | null
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5ImagePublicApi
  attachEvent: ((eventId: string, handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi) & ((eventId: string, data: unknown, handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi)
  attachEventOnce: Ui5ImagePublicApi['attachEvent']
  detachEvent: (eventId: string, handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5ImagePublicApi | boolean
  attachFormatError: Ui5ImageAttachManagedObjectEvent
  detachFormatError: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5ImagePublicApi
  attachParseError: Ui5ImageAttachManagedObjectEvent
  detachParseError: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5ImagePublicApi
  attachValidationError: Ui5ImageAttachManagedObjectEvent
  detachValidationError: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5ImagePublicApi
  attachValidationSuccess: Ui5ImageAttachManagedObjectEvent
  detachValidationSuccess: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5ImagePublicApi
  attachModelContextChange: Ui5ImageAttachManagedObjectEvent
  detachModelContextChange: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => Ui5ImagePublicApi
  fireModelContextChange: () => Ui5ImagePublicApi
  getDomRef: () => HTMLElement | null
  getInterface: () => Ui5ImagePublicApi
  isDestroyed: () => boolean
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ImagePublicApi
  allowTextSelection: (allow: boolean) => Ui5ImagePublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5ImagePublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5ImagePublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5ImagePublicApi
  unbindObject: (modelName?: string) => Ui5ImagePublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindContext: Ui5ImagePublicApi['bindObject']
  unbindContext: Ui5ImagePublicApi['unbindObject']
  bindElement: Ui5ImagePublicApi['bindObject']
  unbindElement: Ui5ImagePublicApi['unbindObject']
  getElementBinding: Ui5ImagePublicApi['getObjectBinding']
  bindProperty: (name: string, bindingInfo: Ui5BindingInput) => Ui5ImagePublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5ImagePublicApi
  bindAggregation: (name: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5ImagePublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5ImagePublicApi
  bindDetailBox: (bindingInfo: Ui5BindingInput, template?: unknown) => Ui5ImagePublicApi
  unbindDetailBox: (suppressReset?: boolean) => Ui5ImagePublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5ImagePublicApi
  destroyLayoutData: () => Ui5ImagePublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5ImagePublicApi
  insertDependent: (value: unknown, index: number) => Ui5ImagePublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5ImagePublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5ImagePublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5ImagePublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5ImagePublicApi
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5ImagePublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5ImagePublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5ImagePublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (values: Record<string, unknown> | null): Ui5ImagePublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5ImagePublicApi
  }
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  isBound: (name?: string) => boolean
  getSrc: () => string
  setSrc: (value: string | null) => Ui5ImagePublicApi
  getWidth: () => string
  setWidth: (value: string | null) => Ui5ImagePublicApi
  getHeight: () => string
  setHeight: (value: string | null) => Ui5ImagePublicApi
  getDecorative: () => boolean
  setDecorative: (value: boolean) => Ui5ImagePublicApi
  getAlt: () => string
  setAlt: (value: string | null) => Ui5ImagePublicApi
  getTooltip: () => string | null
  setTooltip: (value: string | null) => Ui5ImagePublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null
  destroyTooltip: () => Ui5ImagePublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5ImageAssociationValue | null) => Ui5ImagePublicApi
  getActiveSrc: () => string
  setActiveSrc: (value: string | null) => Ui5ImagePublicApi
  getDensityAware: () => boolean
  setDensityAware: (value: boolean) => Ui5ImagePublicApi
  getMode: () => Ui5ImageMode
  setMode: (value: Ui5ImageMode) => Ui5ImagePublicApi
  getLazyLoading: () => boolean
  setLazyLoading: (value: boolean) => Ui5ImagePublicApi
  getUseMap: () => string
  setUseMap: (value: string | null) => Ui5ImagePublicApi
  getBackgroundSize: () => string
  setBackgroundSize: (value: string) => Ui5ImagePublicApi
  getBackgroundPosition: () => string
  setBackgroundPosition: (value: string) => Ui5ImagePublicApi
  getBackgroundRepeat: () => string
  setBackgroundRepeat: (value: string) => Ui5ImagePublicApi
  getAriaHasPopup: () => Ui5ImageHasPopup
  setAriaHasPopup: (value: Ui5ImageHasPopup) => Ui5ImagePublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5ImageAssociationValue) => Ui5ImagePublicApi
  removeAriaLabelledBy: (value: number | Ui5ImageAssociationValue) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5ImageAssociationValue) => Ui5ImagePublicApi
  removeAriaDescribedBy: (value: number | Ui5ImageAssociationValue) => string | null
  removeAllAriaDescribedBy: () => string[]
  getAriaDetails: () => string[]
  addAriaDetails: (value: Ui5ImageAssociationValue) => Ui5ImagePublicApi
  removeAriaDetails: (value: number | Ui5ImageAssociationValue) => string | null
  removeAllAriaDetails: () => string[]
  getDetailBox: () => Ui5ImageDetailBox | null
  setDetailBox: (value: Ui5ImageDetailBox | null) => Ui5ImagePublicApi
  destroyDetailBox: () => Ui5ImagePublicApi
  getAggregation: (name: 'detailBox' | 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig') => unknown
  setAggregation: (name: 'detailBox' | 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig', value: unknown) => Ui5ImagePublicApi
  destroyAggregation: (name: 'detailBox' | 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig') => Ui5ImagePublicApi
  getProperty: (name: keyof Ui5ImageProps) => unknown
  setProperty: (name: keyof Ui5ImageProps, value: unknown) => Ui5ImagePublicApi
  getFocusDomRef: () => HTMLElement | null
  getAccessibilityInfo: () => { role: 'button' | 'img', type: string, description: string, focusable: boolean } | null
  focus: (focusInfo?: Ui5ImageFocusInfo) => void
  isFocusable: () => boolean
  getFormDoNotAdjustWidth: () => true
  firePress: () => Ui5ImagePublicApi
  fireTap: () => Ui5ImagePublicApi
  fireLoad: () => Ui5ImagePublicApi
  fireError: () => Ui5ImagePublicApi
  attachPress: ((handler: Ui5ImageEventHandler, listener?: unknown) => Ui5ImagePublicApi) & ((data: unknown, handler: Ui5ImageEventHandler, listener?: unknown) => Ui5ImagePublicApi)
  detachPress: (handler: Ui5ImageEventHandler, listener?: unknown) => Ui5ImagePublicApi
  attachTap: Ui5ImagePublicApi['attachPress']
  detachTap: Ui5ImagePublicApi['detachPress']
  attachLoad: Ui5ImagePublicApi['attachPress']
  detachLoad: Ui5ImagePublicApi['detachPress']
  attachError: Ui5ImagePublicApi['attachPress']
  detachError: Ui5ImagePublicApi['detachPress']
}
