import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5SwitchType = 'Default' | 'AcceptReject'
export type Ui5SwitchProperty = 'state' | 'enabled' | 'editable' | 'customTextOn' | 'customTextOff' | 'type' | 'name' | 'visible' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds'
export type Ui5SwitchAssociationValue = string | { getId: () => string }
export type Ui5SwitchBrowserEventHandler = (this: unknown, event: Event) => unknown
export interface Ui5SwitchEvent {
  readonly type: string
  readonly target: Ui5SwitchPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5SwitchPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
}
export type Ui5SwitchEventHandler = (this: unknown, event: Ui5SwitchEvent, data?: unknown) => unknown
export interface Ui5SwitchEventAttach {
  (handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
  (data: unknown, handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
}
export type Ui5SwitchFocusInfo = FocusOptions & { targetInfo?: unknown }
export interface Ui5SwitchEventDelegate {
  onfocusin?: (event: FocusEvent) => unknown
  onfocusout?: (event: FocusEvent) => unknown
  onmouseover?: (event: MouseEvent) => unknown
  onmouseout?: (event: MouseEvent) => unknown
}
export interface Ui5SwitchTooltipBaseLike {
  isA?: (name: string | string[]) => boolean
  _currentControl?: Ui5SwitchPublicApi
  getText?: () => string | null | undefined
  destroy?: () => unknown
  onfocusin?: Ui5SwitchEventDelegate['onfocusin']
  onfocusout?: Ui5SwitchEventDelegate['onfocusout']
  onmouseover?: Ui5SwitchEventDelegate['onmouseover']
  onmouseout?: Ui5SwitchEventDelegate['onmouseout']
}
export type Ui5SwitchTooltip = string | Ui5SwitchTooltipBaseLike | null

export interface Ui5SwitchProps {
  id?: string
  state?: boolean
  customTextOn?: string
  customTextOff?: string
  enabled?: boolean
  name?: string
  type?: Ui5SwitchType
  editable?: boolean
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  fieldGroupIds?: string[]
  ariaLabelledBy?: Ui5SwitchAssociationValue[]
  fieldHelpDisplay?: Ui5SwitchAssociationValue | null
  tooltip?: Ui5SwitchTooltip
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: unknown | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
}

export interface Ui5SwitchChangeEvent {
  readonly type: 'change'
  readonly target: Ui5SwitchPublicApi
  readonly parameters: Readonly<{ state: boolean }>
  getId: () => 'change'
  getSource: () => Ui5SwitchPublicApi
  getParameter: (name: string) => boolean | undefined
  getParameters: () => Readonly<{ state: boolean }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
}
export type Ui5SwitchChangeHandler = (event: Ui5SwitchChangeEvent, data?: unknown) => unknown

export interface Ui5SwitchValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5SwitchPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5SwitchPublicApi
  getParameter: (name: string) => readonly string[] | undefined
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
}
export type Ui5SwitchValidateFieldGroupHandler = (event: Ui5SwitchValidateFieldGroupEvent, data?: unknown) => unknown

export interface Ui5SwitchPublicApi {
  getId: () => string
  getIdForLabel: () => string
  getParent: () => unknown | null
  getDomRef: (suffix?: string) => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getInvisibleElementId: () => string
  getInvisibleElementText: (state: boolean) => string
  getInterface: () => Ui5SwitchPublicApi
  isDestroyed: () => boolean
  isDestroyStarted: () => boolean
  allowTextSelection: (allow: boolean) => Ui5SwitchPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5SwitchPublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  destroy: () => Ui5SwitchPublicApi
  isA: (name: string | string[]) => boolean
  getOriginInfo: (propertyName: string) => unknown | null
  toString: () => string
  getOverflowToolbarConfig: () => { propsUnrelatedToSize: Array<'enabled' | 'state'> }
  _getToolbarInteractive: () => true
  getAccessibilityInfo: () => { role: 'switch', type: string, description: string, focusable: boolean, enabled: boolean, editable: boolean }
  isFocusable: () => boolean
  getState: () => boolean
  setState: (value: boolean) => Ui5SwitchPublicApi
  attachChange: ((handler: Ui5SwitchChangeHandler, listener?: unknown) => Ui5SwitchPublicApi) & ((data: unknown, handler: Ui5SwitchChangeHandler, listener?: unknown) => Ui5SwitchPublicApi)
  detachChange: (handler: Ui5SwitchChangeHandler, listener?: unknown) => Ui5SwitchPublicApi
  fireChange: (parameters: { state?: boolean }) => Ui5SwitchPublicApi
  attachEvent: {
    (eventId: string, handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
    (eventId: string, data: unknown, handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
  }
  attachEventOnce: Ui5SwitchPublicApi['attachEvent']
  attachFormatError: Ui5SwitchEventAttach
  attachModelContextChange: Ui5SwitchEventAttach
  attachParseError: Ui5SwitchEventAttach
  attachValidationError: Ui5SwitchEventAttach
  attachValidationSuccess: Ui5SwitchEventAttach
  detachEvent: (eventId: string, handler: Ui5SwitchEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  detachFormatError: (handler: Ui5SwitchEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  detachModelContextChange: (handler: Ui5SwitchEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  detachParseError: (handler: Ui5SwitchEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  detachValidationError: (handler: Ui5SwitchEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  detachValidationSuccess: (handler: Ui5SwitchEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5SwitchPublicApi | boolean
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5SwitchPublicApi
  fireModelContextChange: () => Ui5SwitchPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5SwitchPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5SwitchPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5SwitchPublicApi
  hasListeners: (eventId: string) => boolean
  getEnabled: () => boolean
  setEnabled: (value: boolean | null) => Ui5SwitchPublicApi
  getEditable: () => boolean
  setEditable: (value: boolean | null) => Ui5SwitchPublicApi
  getCustomTextOn: () => string
  setCustomTextOn: (value: string) => Ui5SwitchPublicApi
  getCustomTextOff: () => string
  setCustomTextOff: (value: string) => Ui5SwitchPublicApi
  getType: () => Ui5SwitchType
  setType: (value: Ui5SwitchType) => Ui5SwitchPublicApi
  getName: () => string
  setName: (value: string) => Ui5SwitchPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5SwitchPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5SwitchPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5SwitchPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5SwitchPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5SwitchPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5SwitchPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: Ui5SwitchPublicApi['getControlsByFieldGroupId']
  triggerValidateFieldGroup: (ids: string[]) => Ui5SwitchPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5SwitchPublicApi
  attachValidateFieldGroup: ((handler: Ui5SwitchValidateFieldGroupHandler, listener?: unknown) => Ui5SwitchPublicApi) & ((data: unknown, handler: Ui5SwitchValidateFieldGroupHandler, listener?: unknown) => Ui5SwitchPublicApi)
  detachValidateFieldGroup: (handler: Ui5SwitchValidateFieldGroupHandler, listener?: unknown) => Ui5SwitchPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5SwitchAssociationValue) => Ui5SwitchPublicApi
  removeAriaLabelledBy: (value: Ui5SwitchAssociationValue | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAssociation: (name: string, defaultForCreation?: null | string[]) => string | string[] | null
  setAssociation: (name: string, value: Ui5SwitchAssociationValue | null, suppressInvalidate?: boolean) => Ui5SwitchPublicApi
  addAssociation: (name: string, value: Ui5SwitchAssociationValue, suppressInvalidate?: boolean) => Ui5SwitchPublicApi
  removeAssociation: (name: string, valueOrIndex: unknown, suppressInvalidate?: boolean) => string | null
  removeAllAssociation: (name: string, suppressInvalidate?: boolean) => string[]
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5SwitchAssociationValue | null) => Ui5SwitchPublicApi
  getProperty: (name: Ui5SwitchProperty) => unknown
  setProperty: (name: Ui5SwitchProperty, value: unknown, suppressInvalidate?: boolean) => Ui5SwitchPublicApi
  resetProperty: (name: string) => Ui5SwitchPublicApi
  bindProperty: (name: string, binding: Ui5BindingInput) => Ui5SwitchPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5SwitchPublicApi
  bindAggregation: (name: string, binding: Ui5BindingInput, template?: unknown) => Ui5SwitchPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5SwitchPublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  getBindingPath: (name: string) => string | undefined
  isBound: (name?: string) => boolean
  bindObject: (binding: Ui5BindingInput) => Ui5SwitchPublicApi
  unbindObject: (modelName?: string) => Ui5SwitchPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindContext: Ui5SwitchPublicApi['bindObject']
  unbindContext: Ui5SwitchPublicApi['unbindObject']
  bindElement: Ui5SwitchPublicApi['bindObject']
  unbindElement: Ui5SwitchPublicApi['unbindObject']
  getElementBinding: Ui5SwitchPublicApi['getObjectBinding']
  addStyleClass: (styleClass: string, suppressRerendering?: boolean) => Ui5SwitchPublicApi
  removeStyleClass: (styleClass: string, suppressRerendering?: boolean) => Ui5SwitchPublicApi
  toggleStyleClass: (styleClass: string, add?: boolean) => Ui5SwitchPublicApi
  hasStyleClass: (styleClass: string) => boolean
  focus: (focusInfo?: Ui5SwitchFocusInfo) => void
  findAggregatedObjects: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5SwitchPublicApi
  prop: (name: string, ...values: unknown[]) => unknown
  getTooltip: () => Ui5SwitchTooltip
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5SwitchPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5SwitchPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5SwitchPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (values: Record<string, unknown> | null): Ui5SwitchPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5SwitchPublicApi
  }
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5SwitchPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5SwitchPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  setTooltip: (value: Ui5SwitchTooltip) => Ui5SwitchPublicApi
  addDelegate: (delegate: Ui5SwitchEventDelegate, callBefore?: boolean, listener?: unknown) => Ui5SwitchPublicApi
  removeDelegate: (delegate: Ui5SwitchEventDelegate) => Ui5SwitchPublicApi
  addEventDelegate: (delegate: Ui5SwitchEventDelegate, listener?: unknown) => Ui5SwitchPublicApi
  removeEventDelegate: (delegate: Ui5SwitchEventDelegate) => Ui5SwitchPublicApi
  attachBrowserEvent: (eventType: string, handler: Ui5SwitchBrowserEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  detachBrowserEvent: (eventType: string, handler: Ui5SwitchBrowserEventHandler, listener?: unknown) => Ui5SwitchPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5SwitchPublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5SwitchPublicApi
  destroyLayoutData: () => Ui5SwitchPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5SwitchPublicApi
  insertDependent: (value: unknown, index: number) => Ui5SwitchPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5SwitchPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5SwitchPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5SwitchPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5SwitchPublicApi
  getAggregation: (name: 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig') => Ui5SwitchTooltip | Ui5CustomData[] | unknown[] | unknown | null
  setAggregation: (name: 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig', value: Ui5SwitchTooltip | Array<Ui5CustomData | Ui5CustomDataSettings> | unknown[] | unknown | null) => Ui5SwitchPublicApi
  destroyAggregation: (name: 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig') => Ui5SwitchPublicApi
}
