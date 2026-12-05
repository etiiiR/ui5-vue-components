import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5PopoverContent = VNode

export type Ui5PopoverPlacement
  = | 'Top' | 'Bottom' | 'Left' | 'Right'
    | 'Vertical' | 'VerticalPreferedTop' | 'VerticalPreferredTop' | 'VerticalPreferedBottom' | 'VerticalPreferredBottom'
    | 'Horizontal' | 'HorizontalPreferedLeft' | 'HorizontalPreferredLeft' | 'HorizontalPreferedRight' | 'HorizontalPreferredRight'
    | 'PreferredLeftOrFlip' | 'PreferredRightOrFlip' | 'PreferredTopOrFlip' | 'PreferredBottomOrFlip' | 'Auto'
export type Ui5PopoverTitleAlignment = 'Auto' | 'Start' | 'Center'
export type Ui5PopoverAssociationTarget = Ui5PopoverContent | HTMLElement | string | { getId: () => string } | null
export type Ui5PopoverAggregationName = 'content' | 'customHeader' | 'subHeader' | 'footer' | 'beginButton' | 'endButton' | 'initialFocus' | 'tooltip' | 'layoutData' | 'customData' | 'dependents' | 'dragDropConfig'

export interface Ui5PopoverProps {
  /** Internal: Popup#setAutoClose; false keeps the popover open on outside interaction (MessagePopover). */
  _autoClose?: boolean
  /** Internal: Popover#_setAriaModal; false omits aria-modal (MessagePopover). */
  _ariaModal?: boolean
  /** Internal: Popover#_setAriaRoleApplication; the content area gets role="application" (ActionSheet). */
  _ariaRoleApplication?: boolean
  /** Internal (NavigationList#_adaptPopoverPositionParams without arrow): Left / Right placements dock the tops ("begin top" at "end top"). */
  _alignTop?: boolean
  /** Internal: the gap to the opener for Left / Right placements (NavigationList: 8px). */
  _sideGap?: number
  /** Internal: OverflowToolbar's _adaptPositionParams override; Top/Bottom placements align the popover end edge with the opener end edge instead of centering. */
  _alignEnd?: boolean
  busy?: boolean
  blocked?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: 'Auto' | 'Small' | 'Medium' | 'Large' | 'Section'
  id?: string
  visible?: boolean
  content?: Ui5PopoverContent[]
  customHeader?: Ui5PopoverContent | null
  subHeader?: Ui5PopoverContent | null
  footer?: Ui5PopoverContent | null
  beginButton?: Ui5PopoverContent | null
  endButton?: Ui5PopoverContent | null
  /** @deprecated Use beginButton. A Vue VNode can be passed to connect the deprecated association and aggregation. */
  leftButton?: Ui5PopoverAssociationTarget
  /** @deprecated Use endButton. A Vue VNode can be passed to connect the deprecated association and aggregation. */
  rightButton?: Ui5PopoverAssociationTarget
  open?: boolean
  openBy?: string | HTMLElement | null
  placement?: Ui5PopoverPlacement
  showHeader?: boolean
  title?: string | null
  titleAlignment?: Ui5PopoverTitleAlignment
  modal?: boolean
  offsetX?: number
  offsetY?: number
  showArrow?: boolean
  resizable?: boolean
  /** @deprecated This property has no effect in SAPUI5. */
  bounce?: boolean | null
  contentWidth?: string | null
  contentMinWidth?: string
  contentHeight?: string | null
  maxHeight?: string | null
  verticalScrolling?: boolean
  horizontalScrolling?: boolean
  /** @deprecated Use verticalScrolling and horizontalScrolling. */
  enableScrolling?: boolean
  initialFocus?: string | HTMLElement | null
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
  fieldGroupIds?: string[]
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
}

export interface Ui5PopoverValidateFieldGroupEvent {
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
  readonly type: 'validateFieldGroup'
  readonly target: Ui5PopoverPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5PopoverPublicApi
  getParameter: (name: 'fieldGroupIds') => readonly string[]
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
}

export type Ui5PopoverValidateFieldGroupHandler = (event: Ui5PopoverValidateFieldGroupEvent, data?: unknown) => unknown

export type Ui5PopoverLifecycleEventName = 'beforeOpen' | 'afterOpen' | 'beforeClose' | 'afterClose'
export interface Ui5PopoverLifecycleEvent {
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
  readonly type: Ui5PopoverLifecycleEventName
  readonly target: Ui5PopoverPublicApi
  readonly openBy: HTMLElement | null
  readonly parameters: Readonly<{ openBy: HTMLElement | null }>
  getId: () => Ui5PopoverLifecycleEventName
  getSource: () => Ui5PopoverPublicApi
  getParameter: (name: 'openBy') => HTMLElement | null
  getParameters: () => Readonly<{ openBy: HTMLElement | null }>
  preventDefault: () => void
}
export type Ui5PopoverLifecycleHandler = (event: Ui5PopoverLifecycleEvent, data?: unknown) => unknown
export interface Ui5PopoverGenericEvent {
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
  getId: () => string
  getSource: () => Ui5PopoverPublicApi
  getParameters: () => Readonly<Record<string, unknown>>
  getParameter: (name: string) => unknown
}
export type Ui5PopoverGenericHandler = (this: unknown, event: Ui5PopoverGenericEvent, data?: unknown) => unknown
export type Ui5PopoverGenericAttach = ((handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi) & ((data: unknown, handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi)
export interface Ui5PopoverEventDelegate { [eventName: string]: unknown }

export interface Ui5PopoverPublicApi {
  addEventDelegate: (delegate: Ui5PopoverEventDelegate, listener?: unknown) => Ui5PopoverPublicApi
  removeEventDelegate: (delegate: Ui5PopoverEventDelegate) => Ui5PopoverPublicApi
  findAggregatedObjects: (recursive?: boolean, predicate?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, predicate?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  getControlsByFieldGroupId: (ids?: string | string[]) => Array<{ getId: () => string, getDomRef: () => HTMLElement, getFieldGroupIds: () => string[] }>
  getControlsByFieldGroup: (ids?: string | string[]) => Array<{ getId: () => string, getDomRef: () => HTMLElement, getFieldGroupIds: () => string[] }>
  data: {
    (): Record<string, unknown>
    (key: string): unknown
    (key: string, value: unknown, writeToDom?: boolean): Ui5PopoverPublicApi
    (values: Record<string, unknown> | null): Ui5PopoverPublicApi
  }
  getInterface: () => Ui5PopoverPublicApi
  getParent: () => unknown
  getEventingParent: () => unknown
  getOriginInfo: (property: string) => unknown
  isPropertyInitial: (property: string) => boolean
  applySettings: (settings: Record<string, unknown>) => Ui5PopoverPublicApi
  clone: (suffix?: string) => VNode
  rerender: () => void
  destroy: () => void
  isDestroyed: () => boolean
  getFocusDomRef: () => HTMLElement | null
  focus: (options?: FocusOptions) => void
  getFocusInfo: () => { id: string }
  applyFocusInfo: (options?: FocusOptions) => Ui5PopoverPublicApi
  isFocusable: () => boolean
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (target: Ui5PopoverAssociationTarget) => Ui5PopoverPublicApi
  attachFormatError: Ui5PopoverGenericAttach
  detachFormatError: (handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5PopoverPublicApi
  attachParseError: Ui5PopoverGenericAttach
  detachParseError: (handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5PopoverPublicApi
  attachValidationError: Ui5PopoverGenericAttach
  detachValidationError: (handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5PopoverPublicApi
  attachValidationSuccess: Ui5PopoverGenericAttach
  detachValidationSuccess: (handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5PopoverPublicApi
  attachModelContextChange: Ui5PopoverGenericAttach
  detachModelContextChange: (handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi
  fireModelContextChange: (parameters?: Record<string, unknown>) => Ui5PopoverPublicApi
  getCustomData: () => unknown[]
  addCustomData: (value: unknown) => Ui5PopoverPublicApi
  insertCustomData: (value: unknown, index: number) => Ui5PopoverPublicApi
  removeCustomData: (value: unknown) => unknown
  removeAllCustomData: () => unknown[]
  destroyCustomData: () => Ui5PopoverPublicApi
  indexOfCustomData: (value: unknown) => number
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5PopoverPublicApi
  insertDependent: (value: unknown, index: number) => Ui5PopoverPublicApi
  removeDependent: (value: unknown) => unknown
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5PopoverPublicApi
  indexOfDependent: (value: unknown) => number
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5PopoverPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5PopoverPublicApi
  removeDragDropConfig: (value: unknown) => unknown
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5PopoverPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  bindObject: (info: Ui5BindingInput) => Ui5PopoverPublicApi
  bindContext: (info: Ui5BindingInput) => Ui5PopoverPublicApi
  bindElement: (info: Ui5BindingInput) => Ui5PopoverPublicApi
  unbindObject: (modelName?: string) => Ui5PopoverPublicApi
  unbindContext: (modelName?: string) => Ui5PopoverPublicApi
  unbindElement: (modelName?: string) => Ui5PopoverPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  attachEvent: (name: string, dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5PopoverPublicApi
  attachEventOnce: (name: string, dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5PopoverPublicApi
  detachEvent: (name: string, handler: Ui5PopoverGenericHandler, listener?: unknown) => Ui5PopoverPublicApi
  fireEvent: {
    (name: string, parameters?: Record<string, unknown>): Ui5PopoverPublicApi
    (name: string, parameters: Record<string, unknown> | undefined, allowPreventDefault: true, enableEventBubbling?: boolean): boolean
    (name: string, parameters: Record<string, unknown> | undefined, allowPreventDefault: boolean, enableEventBubbling?: boolean): Ui5PopoverPublicApi | boolean
  }
  hasListeners: (name: string) => boolean
  getProperty: (name: string) => unknown
  setProperty: (name: string, value: unknown) => Ui5PopoverPublicApi
  resetProperty: (name: string) => Ui5PopoverPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5PopoverPublicApi
  isBusy: () => boolean
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5PopoverPublicApi
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5PopoverPublicApi
  getBusyIndicatorSize: () => NonNullable<Ui5PopoverProps['busyIndicatorSize']>
  setBusyIndicatorSize: (value: NonNullable<Ui5PopoverProps['busyIndicatorSize']>) => Ui5PopoverPublicApi
  bindProperty: (name: string, info: Ui5BindingInput) => Ui5PopoverPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5PopoverPublicApi
  bindAggregation: (name: string, info: Ui5BindingInput) => Ui5PopoverPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5PopoverPublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  getBindingPath: (name: string) => string | undefined
  isBound: (name: string) => boolean
  getAssociation: (name: string) => string | string[] | null
  setAssociation: (name: string, value: Ui5PopoverAssociationTarget) => Ui5PopoverPublicApi
  addAssociation: (name: string, value: Ui5PopoverAssociationTarget) => Ui5PopoverPublicApi
  removeAssociation: (name: string, value: Ui5PopoverAssociationTarget | number) => string | null
  removeAllAssociation: (name: string) => string[]
  fireBeforeOpen: (parameters?: { openBy?: HTMLElement | null }) => Ui5PopoverPublicApi
  fireAfterOpen: (parameters?: { openBy?: HTMLElement | null }) => Ui5PopoverPublicApi
  fireBeforeClose: (parameters?: { openBy?: HTMLElement | null }) => Ui5PopoverPublicApi
  fireAfterClose: (parameters?: { openBy?: HTMLElement | null }) => Ui5PopoverPublicApi
  removeAllAriaLabelledBy: () => string[]
  removeAllAriaDescribedBy: () => string[]
  destroyInitialFocus: () => Ui5PopoverPublicApi
  prop: ((propertyName: string) => unknown) & ((propertyName: string, value: unknown) => Ui5PopoverPublicApi | undefined)
  getId: () => string
  toString: () => string
  getIdForLabel: () => string
  getDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (visible: boolean) => Ui5PopoverPublicApi
  allowTextSelection: (allow: boolean) => Ui5PopoverPublicApi
  addStyleClass: (styleClass: string | null | undefined) => Ui5PopoverPublicApi
  removeStyleClass: (styleClass: string | null | undefined) => Ui5PopoverPublicApi
  toggleStyleClass: (styleClass: string | null | undefined, add?: boolean) => Ui5PopoverPublicApi
  hasStyleClass: (styleClass: string | null | undefined) => boolean
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getTooltip: () => Ui5ElementTooltip
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5PopoverPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5PopoverPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  setTooltip: (tooltip: Ui5ElementTooltip) => Ui5PopoverPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5PopoverPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5PopoverPublicApi
  destroyLayoutData: () => Ui5PopoverPublicApi
  getAggregation: (name: Ui5PopoverAggregationName, defaultForCreation?: unknown) => unknown
  setAggregation: (name: Ui5PopoverAggregationName, value: unknown, suppressInvalidate?: boolean) => Ui5PopoverPublicApi
  indexOfAggregation: (name: Ui5PopoverAggregationName, object: unknown) => number
  insertAggregation: (name: Ui5PopoverAggregationName, object: unknown, index: number, suppressInvalidate?: boolean) => Ui5PopoverPublicApi
  addAggregation: (name: Ui5PopoverAggregationName, object: unknown, suppressInvalidate?: boolean) => Ui5PopoverPublicApi
  removeAggregation: (name: Ui5PopoverAggregationName, objectOrIndex: unknown, suppressInvalidate?: boolean) => unknown
  removeAllAggregation: (name: Ui5PopoverAggregationName, suppressInvalidate?: boolean) => unknown[]
  destroyAggregation: (name: Ui5PopoverAggregationName, suppressInvalidate?: boolean) => Ui5PopoverPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5PopoverPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  triggerValidateFieldGroup: (ids: string[]) => void
  attachValidateFieldGroup: ((handler: Ui5PopoverValidateFieldGroupHandler, listener?: unknown) => Ui5PopoverPublicApi) & ((data: unknown, handler: Ui5PopoverValidateFieldGroupHandler, listener?: unknown) => Ui5PopoverPublicApi)
  detachValidateFieldGroup: (handler: Ui5PopoverValidateFieldGroupHandler, listener?: unknown) => Ui5PopoverPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5PopoverPublicApi
  attachBeforeOpen: ((handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi) & ((data: unknown, handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi)
  detachBeforeOpen: (handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi
  attachAfterOpen: ((handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi) & ((data: unknown, handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi)
  detachAfterOpen: (handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi
  attachBeforeClose: ((handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi) & ((data: unknown, handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi)
  detachBeforeClose: (handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi
  attachAfterClose: ((handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi) & ((data: unknown, handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi)
  detachAfterClose: (handler: Ui5PopoverLifecycleHandler, listener?: unknown) => Ui5PopoverPublicApi
  attachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5PopoverPublicApi
  detachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5PopoverPublicApi
  getTitle: () => string | null
  setTitle: (title: string | null) => Ui5PopoverPublicApi
  getShowHeader: () => boolean
  setShowHeader: (show: boolean) => Ui5PopoverPublicApi
  getModal: () => boolean
  setModal: (modal: boolean, blockLayerClass?: string) => Ui5PopoverPublicApi
  getOffsetX: () => number
  setOffsetX: (offset: number) => Ui5PopoverPublicApi
  getOffsetY: () => number
  setOffsetY: (offset: number) => Ui5PopoverPublicApi
  getShowArrow: () => boolean
  setShowArrow: (show: boolean) => Ui5PopoverPublicApi
  getResizable: () => boolean
  setResizable: (resizable: boolean) => Ui5PopoverPublicApi
  getBounce: () => boolean | null
  setBounce: (bounce: boolean | null) => Ui5PopoverPublicApi
  getContentWidth: () => string | null
  setContentWidth: (width: string | null) => Ui5PopoverPublicApi
  getContentMinWidth: () => string
  setContentMinWidth: (width: string) => Ui5PopoverPublicApi
  getContentHeight: () => string | null
  setContentHeight: (height: string | null) => Ui5PopoverPublicApi
  getMaxHeight: () => string | null
  setMaxHeight: (height: string | null) => Ui5PopoverPublicApi
  getTitleAlignment: () => Ui5PopoverTitleAlignment
  setTitleAlignment: (alignment: Ui5PopoverTitleAlignment) => Ui5PopoverPublicApi
  getPlacement: () => Ui5PopoverPlacement
  setPlacement: (placement: Ui5PopoverPlacement) => Ui5PopoverPublicApi
  getEnableScrolling: () => boolean
  setEnableScrolling: (enabled: boolean) => Ui5PopoverPublicApi
  getVerticalScrolling: () => boolean
  setVerticalScrolling: (enabled: boolean) => Ui5PopoverPublicApi
  getHorizontalScrolling: () => boolean
  setHorizontalScrolling: (enabled: boolean) => Ui5PopoverPublicApi
  getInitialFocus: () => string | HTMLElement | null
  setInitialFocus: (target: string | HTMLElement | null) => Ui5PopoverPublicApi
  getContent: () => Ui5PopoverContent[]
  addContent: (content: Ui5PopoverContent) => Ui5PopoverPublicApi
  insertContent: (content: Ui5PopoverContent, index: number) => Ui5PopoverPublicApi
  removeContent: (contentOrIndex: Ui5PopoverContent | number) => Ui5PopoverContent | null
  removeAllContent: () => Ui5PopoverContent[]
  destroyContent: () => Ui5PopoverPublicApi
  indexOfContent: (content: Ui5PopoverContent) => number
  getCustomHeader: () => Ui5PopoverContent | null
  setCustomHeader: (content: Ui5PopoverContent | null) => Ui5PopoverPublicApi
  destroyCustomHeader: () => Ui5PopoverPublicApi
  getSubHeader: () => Ui5PopoverContent | null
  setSubHeader: (content: Ui5PopoverContent | null) => Ui5PopoverPublicApi
  destroySubHeader: () => Ui5PopoverPublicApi
  getFooter: () => Ui5PopoverContent | null
  setFooter: (content: Ui5PopoverContent | null) => Ui5PopoverPublicApi
  destroyFooter: () => Ui5PopoverPublicApi
  getBeginButton: () => Ui5PopoverContent | null
  setBeginButton: (content: Ui5PopoverContent | null) => Ui5PopoverPublicApi
  destroyBeginButton: () => Ui5PopoverPublicApi
  getEndButton: () => Ui5PopoverContent | null
  setEndButton: (content: Ui5PopoverContent | null) => Ui5PopoverPublicApi
  destroyEndButton: () => Ui5PopoverPublicApi
  /** @deprecated Use getBeginButton. */
  getLeftButton: () => string | null
  /** @deprecated Use setBeginButton. */
  setLeftButton: (button: Ui5PopoverAssociationTarget) => Ui5PopoverPublicApi
  /** @deprecated Use getEndButton. */
  getRightButton: () => string | null
  /** @deprecated Use setEndButton. */
  setRightButton: (button: Ui5PopoverAssociationTarget) => Ui5PopoverPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (id: Ui5PopoverAssociationTarget) => Ui5PopoverPublicApi
  removeAriaLabelledBy: (idOrIndex: Ui5PopoverAssociationTarget | number) => string | null
  indexOfAriaLabelledBy: (id: Ui5PopoverAssociationTarget) => number
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (id: Ui5PopoverAssociationTarget) => Ui5PopoverPublicApi
  removeAriaDescribedBy: (idOrIndex: Ui5PopoverAssociationTarget | number) => string | null
  indexOfAriaDescribedBy: (id: Ui5PopoverAssociationTarget) => number
  isOpen: () => boolean
  /** Internal: the side the open popover was placed on (Popover#_getCalculatedPlacement). */
  _getCalculatedPlacement: () => 'Top' | 'Bottom' | 'Left' | 'Right'
  /** Internal: re-runs the placement calculation after content moved into the open popover (Popup#_applyPosition). */
  _reposition: () => void
  open: (opener?: string | HTMLElement) => Ui5PopoverPublicApi
  openBy: (opener: string | HTMLElement) => Ui5PopoverPublicApi
  close: () => Ui5PopoverPublicApi
}
