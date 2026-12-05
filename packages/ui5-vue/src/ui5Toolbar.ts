import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ToolbarDesign = 'Auto' | 'Transparent' | 'Info' | 'Solid'
export type Ui5ToolbarStyle = 'Standard' | 'Clear'
export interface Ui5ToolbarBarContext {
  contextClass: string
  internalAriaLabel: string
  tag: 'Footer' | 'Header'
}
export type Ui5ToolbarBarContextName = 'footer' | 'header' | 'subheader'
export type Ui5ToolbarAssociationValue = string | { getId: () => string }
export type Ui5ToolbarBrowserEventHandler = (this: unknown, event: Event) => unknown

/** Internal Toolbar props (not SAPUI5 properties). */
export interface Ui5ToolbarInternalProps {
  /** Toolbar#_setEnableAccessibilty(false) gives 'none': the initial root accessibility role. */
  _rootAccessibilityRole?: string
}

export interface Ui5ToolbarProps extends Ui5ToolbarInternalProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  fieldGroupIds?: string[]
  width?: string | null
  height?: string
  active?: boolean
  enabled?: boolean
  design?: Ui5ToolbarDesign
  style?: Ui5ToolbarStyle
  /** Vue alias that avoids the reserved CSS style attribute. */
  toolbarStyle?: Ui5ToolbarStyle
  ariaHasPopup?: string | null
  ariaLabelledBy?: string[]
  tooltip?: Ui5ElementTooltip
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  dependents?: unknown[]
  layoutData?: object | null
  dragDropConfig?: unknown[]
  fieldHelpDisplay?: Ui5ToolbarAssociationValue | null
}

export type Ui5ToolbarProperty = 'visible' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds' | 'width' | 'height' | 'active' | 'enabled' | 'design' | 'style' | 'ariaHasPopup'

export interface Ui5ToolbarPressEvent {
  readonly type: 'press'
  readonly target: Ui5ToolbarPublicApi
  readonly parameters: Readonly<{ srcControl: Ui5ToolbarPublicApi }>
  srcControl: unknown
  originalEvent?: MouseEvent | KeyboardEvent
  getId: () => 'press'
  getSource: () => Ui5ToolbarPublicApi
  getParameter: (name: 'srcControl') => Ui5ToolbarPublicApi
  getParameters: () => Readonly<{ srcControl: Ui5ToolbarPublicApi }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
}
export interface Ui5ToolbarManagedEvent {
  readonly type: string
  readonly target: Ui5ToolbarPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  readonly defaultPrevented: boolean
  preventDefault: () => void
  cancelBubble: () => void
  getId: () => string
  getSource: () => Ui5ToolbarPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
}
export type Ui5ToolbarManagedEventHandler<TListener = unknown> = (this: TListener, event: Ui5ToolbarManagedEvent, data?: unknown) => unknown
export type Ui5ToolbarEventAttachArguments<TListener = unknown> = [handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener] | [data: unknown, handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener]
export interface Ui5ToolbarFocusInfo { id: string }
export interface Ui5ToolbarAccessibilityInfo {
  children: unknown[]
}
export interface Ui5ToolbarValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5ToolbarPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5ToolbarPublicApi
  getParameter: (name: 'fieldGroupIds') => readonly string[]
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export type Ui5ToolbarValidateFieldGroupHandler = (event: Ui5ToolbarValidateFieldGroupEvent, data?: unknown) => unknown
export interface Ui5ToolbarPublicApi extends Ui5ControlStyleClassApi<Ui5ToolbarPublicApi> {
  getId: () => string
  getIdForLabel: () => string
  getParent: () => unknown | null
  getDomRef: (suffix?: string) => HTMLElement | null
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5ToolbarPublicApi
  applySettings: (settings: Record<string, unknown>) => Ui5ToolbarPublicApi
  getInterface: () => Ui5ToolbarPublicApi
  isDestroyStarted: () => boolean
  isDestroyed: () => boolean
  destroy: () => Ui5ToolbarPublicApi
  allowTextSelection: (allow: boolean) => Ui5ToolbarPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ToolbarPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5ToolbarPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5ToolbarPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5ToolbarPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5ToolbarPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5ToolbarPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5ToolbarPublicApi
  bindObject: (binding: Ui5BindingInput) => Ui5ToolbarPublicApi
  bindContext: (binding: Ui5BindingInput) => Ui5ToolbarPublicApi
  bindElement: (binding: Ui5BindingInput) => Ui5ToolbarPublicApi
  unbindObject: (modelName?: string) => Ui5ToolbarPublicApi
  unbindContext: (modelName?: string) => Ui5ToolbarPublicApi
  unbindElement: (modelName?: string) => Ui5ToolbarPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getBindingContextPath: (modelName?: string) => string | undefined
  bindProperty: (name: Ui5ToolbarProperty, binding: Ui5BindingInput) => Ui5ToolbarPublicApi
  unbindProperty: (name: Ui5ToolbarProperty, suppressReset?: boolean) => Ui5ToolbarPublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  isBound: (name?: string) => boolean
  bindAggregation: (name: string, binding: Ui5BindingInput, templateOrFactory?: unknown) => Ui5ToolbarPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5ToolbarPublicApi
  findAggregatedObjects: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  toString: () => string
  getProperty: (name: Ui5ToolbarProperty) => unknown
  setProperty: (name: Ui5ToolbarProperty, value: unknown) => Ui5ToolbarPublicApi
  prop: {
    (name: string): unknown
    (name: string, value: unknown): Ui5ToolbarPublicApi | undefined
  }
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5ToolbarPublicApi
  getHeight: () => string
  setHeight: (value: string | null) => Ui5ToolbarPublicApi
  getActive: () => boolean
  setActive: (value: boolean) => Ui5ToolbarPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5ToolbarPublicApi
  getDesign: () => Ui5ToolbarDesign
  getActiveDesign: () => Ui5ToolbarDesign
  setDesign: (value: Ui5ToolbarDesign, setAutoDesign?: boolean) => Ui5ToolbarPublicApi
  isContextSensitive: () => boolean
  getHTMLTag: () => string
  setHTMLTag: (tag: string) => Ui5ToolbarPublicApi
  applyTagAndContextClassFor: (context: string) => Ui5ToolbarPublicApi
  _applyContextClassFor: (context: Ui5ToolbarBarContextName) => Ui5ToolbarPublicApi
  _applyTag: (context: Ui5ToolbarBarContextName) => Ui5ToolbarPublicApi
  _getContextOptions: (context: string) => Ui5ToolbarBarContext | null
  getStyle: () => Ui5ToolbarStyle
  setStyle: (value: Ui5ToolbarStyle) => Ui5ToolbarPublicApi
  getAriaHasPopup: () => string | null
  setAriaHasPopup: (value: string | null) => Ui5ToolbarPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5ToolbarPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5ToolbarPublicApi
  getOriginInfo: (propertyName: string) => null
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5ToolbarPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  triggerValidateFieldGroup: (ids: string[]) => void
  attachValidateFieldGroup: ((handler: Ui5ToolbarValidateFieldGroupHandler, listener?: unknown) => Ui5ToolbarPublicApi) & ((data: unknown, handler: Ui5ToolbarValidateFieldGroupHandler, listener?: unknown) => Ui5ToolbarPublicApi)
  detachValidateFieldGroup: (handler: Ui5ToolbarValidateFieldGroupHandler, listener?: unknown) => Ui5ToolbarPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5ToolbarPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (id: string) => Ui5ToolbarPublicApi
  removeAllAriaLabelledBy: () => string[]
  removeAriaLabelledBy: (id: string | { getId: () => string }) => string | null
  getAggregation: (name?: 'content' | 'tooltip' | 'customData' | 'dependents' | 'layoutData' | 'dragDropConfig') => unknown
  indexOfAggregation: (name: 'content' | 'tooltip' | 'customData' | 'dependents' | 'layoutData' | 'dragDropConfig', value: unknown) => number
  setAggregation: (name: 'content' | 'tooltip' | 'customData' | 'dependents' | 'layoutData' | 'dragDropConfig', value: unknown) => Ui5ToolbarPublicApi
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5ToolbarPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5ToolbarPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5ToolbarPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5ToolbarPublicApi
  insertDependent: (value: unknown, index: number) => Ui5ToolbarPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: number | unknown) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5ToolbarPublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5ToolbarPublicApi
  destroyLayoutData: () => Ui5ToolbarPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5ToolbarPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5ToolbarPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: number | unknown) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5ToolbarPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5ToolbarAssociationValue | null) => Ui5ToolbarPublicApi
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5ToolbarPublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5ToolbarPublicApi
  attachBrowserEvent: (eventType: string, handler: Ui5ToolbarBrowserEventHandler, listener?: unknown) => Ui5ToolbarPublicApi
  detachBrowserEvent: (eventType: string, handler: Ui5ToolbarBrowserEventHandler, listener?: unknown) => Ui5ToolbarPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (data: Record<string, unknown> | null): Ui5ToolbarPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5ToolbarPublicApi
  }
  getContent: () => unknown[]
  setContent: (value: unknown[] | null) => Ui5ToolbarPublicApi
  addContent: (content: unknown) => Ui5ToolbarPublicApi
  insertContent: (content: unknown, index: number) => Ui5ToolbarPublicApi
  indexOfContent: (content: unknown) => number
  removeContent: (content: number | unknown) => unknown | null
  removeAllContent: () => unknown[]
  destroyContent: () => Ui5ToolbarPublicApi
  addAggregation: (name: 'content' | 'customData' | 'dependents' | 'dragDropConfig', content: unknown) => Ui5ToolbarPublicApi
  insertAggregation: (name: 'content' | 'customData' | 'dependents' | 'dragDropConfig', content: unknown, index: number) => Ui5ToolbarPublicApi
  removeAggregation: (name: 'content' | 'customData' | 'dependents' | 'dragDropConfig', content: number | unknown) => unknown | null
  removeAllAggregation: (name: 'content' | 'customData' | 'dependents' | 'dragDropConfig') => unknown[]
  destroyAggregation: (name: 'content' | 'tooltip' | 'customData' | 'dependents' | 'layoutData' | 'dragDropConfig') => Ui5ToolbarPublicApi
  getTitleControl: () => unknown | undefined
  getTitleId: () => string
  /** Toolbar#_getAccessibilityRole */
  _getAccessibilityRole: () => string
  /** Toolbar#enhanceAccessibilityState (children such as Buttons reference their own text when the parent has it). */
  enhanceAccessibilityState: (element: unknown, ariaProps: Record<string, unknown>) => Record<string, unknown> | undefined
  /** BarInPageEnabler#_getRootAccessibilityRole */
  _getRootAccessibilityRole: () => string
  /** BarInPageEnabler#_setRootAccessibilityRole */
  _setRootAccessibilityRole: (value: string) => Ui5ToolbarPublicApi
  /** BarInPageEnabler#_getRootAriaLevel */
  _getRootAriaLevel: () => string | undefined
  /** BarInPageEnabler#_setRootAriaLevel */
  _setRootAriaLevel: (value: string) => Ui5ToolbarPublicApi
  getAccessibilityInfo: () => Ui5ToolbarAccessibilityInfo
  getFocusDomRef: () => HTMLElement | null
  getFocusInfo: () => Ui5ToolbarFocusInfo
  applyFocusInfo: (_info?: Ui5ToolbarFocusInfo) => void
  focus: () => void
  isFocusable: () => boolean
  attachPress: (handler: (event: Ui5ToolbarPressEvent) => void) => Ui5ToolbarPublicApi
  detachPress: (handler: (event: Ui5ToolbarPressEvent) => void) => Ui5ToolbarPublicApi
  firePress: () => Ui5ToolbarPublicApi
  attachEvent: <TListener = unknown>(eventId: string, ...args: Ui5ToolbarEventAttachArguments<TListener>) => Ui5ToolbarPublicApi
  attachEventOnce: <TListener = unknown>(eventId: string, ...args: Ui5ToolbarEventAttachArguments<TListener>) => Ui5ToolbarPublicApi
  detachEvent: <TListener = unknown>(eventId: string, handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener) => Ui5ToolbarPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5ToolbarPublicApi | boolean
  hasListeners: (eventId: string) => boolean
  attachFormatError: <TListener = unknown>(...args: Ui5ToolbarEventAttachArguments<TListener>) => Ui5ToolbarPublicApi
  detachFormatError: <TListener = unknown>(handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener) => Ui5ToolbarPublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5ToolbarPublicApi
  attachParseError: <TListener = unknown>(...args: Ui5ToolbarEventAttachArguments<TListener>) => Ui5ToolbarPublicApi
  detachParseError: <TListener = unknown>(handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener) => Ui5ToolbarPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5ToolbarPublicApi
  attachValidationError: <TListener = unknown>(...args: Ui5ToolbarEventAttachArguments<TListener>) => Ui5ToolbarPublicApi
  detachValidationError: <TListener = unknown>(handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener) => Ui5ToolbarPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5ToolbarPublicApi
  attachValidationSuccess: <TListener = unknown>(...args: Ui5ToolbarEventAttachArguments<TListener>) => Ui5ToolbarPublicApi
  detachValidationSuccess: <TListener = unknown>(handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener) => Ui5ToolbarPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5ToolbarPublicApi
  attachModelContextChange: <TListener = unknown>(...args: Ui5ToolbarEventAttachArguments<TListener>) => Ui5ToolbarPublicApi
  detachModelContextChange: <TListener = unknown>(handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener) => Ui5ToolbarPublicApi
  fireModelContextChange: (parameters?: Record<string, unknown>) => Ui5ToolbarPublicApi
}
