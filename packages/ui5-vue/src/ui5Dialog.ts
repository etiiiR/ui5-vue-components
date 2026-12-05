import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode, VNodeChild } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5DialogType = 'Standard' | 'Message'
export type Ui5DialogValueState = 'None' | 'Success' | 'Warning' | 'Error' | 'Information'
export type Ui5DialogRole = 'Dialog' | 'AlertDialog'
export type Ui5DialogTitleAlignment = 'Auto' | 'Start' | 'Center' | 'None'
export type Ui5DialogBusyIndicatorSize = 'Auto' | 'Large' | 'Medium' | 'Small' | 'Section'
export type Ui5DialogAssociationValue = string | { getId: () => string }
export type Ui5DialogButtonAssociationTarget = VNode | HTMLElement | Ui5DialogAssociationValue | null
export type Ui5DialogEscapeHandler = (actions: { resolve: () => void, reject: () => void }) => void
export type Ui5DialogAggregationName = 'content' | 'buttons' | 'beginButton' | 'endButton' | 'footer' | 'subHeader' | 'customHeader' | 'tooltip' | 'layoutData'

export interface Ui5DialogFocusInfo {
  id: string
  dialogActiveElement: Element | null
  preventScroll?: boolean
}

export interface Ui5DialogProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5DialogBusyIndicatorSize
  fieldGroupIds?: string[]
  open?: boolean
  icon?: string | null
  title?: string | null
  showHeader?: boolean
  type?: Ui5DialogType
  state?: Ui5DialogValueState
  role?: Ui5DialogRole
  stretch?: boolean
  stretchOnPhone?: boolean
  showFullScreenButton?: boolean
  contentWidth?: string | null
  contentHeight?: string | null
  horizontalScrolling?: boolean
  verticalScrolling?: boolean
  resizable?: boolean
  draggable?: boolean
  closeOnNavigation?: boolean
  escapeHandler?: Ui5DialogEscapeHandler | null
  titleAlignment?: Ui5DialogTitleAlignment
  ariaLabelledBy?: Ui5DialogAssociationValue[]
  ariaDescribedBy?: Ui5DialogAssociationValue[]
  initialFocus?: string | Ui5DialogAssociationValue | null
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
  content?: VNodeChild[]
  buttons?: VNode[]
  beginButton?: VNode | null
  endButton?: VNode | null
  footer?: VNodeChild | null
  subHeader?: VNodeChild | null
  customHeader?: VNodeChild | null
}

export type Ui5DialogButton = VNode

export interface Ui5DialogEvent {
  readonly type: 'beforeOpen' | 'afterOpen' | 'beforeClose' | 'afterClose'
  readonly target: Ui5DialogPublicApi
  readonly parameters: Readonly<{ origin: unknown }>
  getId: () => Ui5DialogEvent['type']
  getSource: () => Ui5DialogPublicApi
  getParameter: (name: 'origin') => unknown
  getParameters: () => Readonly<{ origin: unknown }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5DialogLifecycleEventName = Ui5DialogEvent['type']
export type Ui5DialogEventHandler = (event: Ui5DialogEvent, data?: unknown) => void

export interface Ui5DialogValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5DialogPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5DialogPublicApi
  getParameter: (name: 'fieldGroupIds') => readonly string[]
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5DialogValidateFieldGroupEventHandler = (event: Ui5DialogValidateFieldGroupEvent, data?: unknown) => void

export interface Ui5DialogPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getFocusInfo: () => Ui5DialogFocusInfo
  applyFocusInfo: (focusInfo?: Ui5DialogFocusInfo) => Ui5DialogPublicApi
  focus: (options?: FocusOptions) => Ui5DialogPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5DialogPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5DialogPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5DialogPublicApi
  unbindObject: (modelName?: string) => Ui5DialogPublicApi
  bindContext: (bindingInfo: Ui5BindingInput) => Ui5DialogPublicApi
  unbindContext: (modelName?: string) => Ui5DialogPublicApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5DialogPublicApi
  unbindElement: (modelName?: string) => Ui5DialogPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  isBound: (name?: string) => boolean
  getProperty: <Name extends Ui5DialogPropertyName>(name: Name) => Ui5DialogProps[Name]
  setProperty: <Name extends Ui5DialogPropertyName>(name: Name, value: Ui5DialogProps[Name]) => Ui5DialogPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5DialogPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5DialogPublicApi
  getBusy: () => boolean
  isBusy: () => boolean
  setBusy: (value: boolean) => Ui5DialogPublicApi
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5DialogPublicApi
  getBusyIndicatorSize: () => Ui5DialogBusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5DialogBusyIndicatorSize) => Ui5DialogPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5DialogPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => void
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5DialogPublicApi
  attachValidateFieldGroup: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5DialogPublicApi
  detachValidateFieldGroup: (handler: Ui5DialogValidateFieldGroupEventHandler, listener?: unknown) => Ui5DialogPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5DialogPublicApi
  destroyTooltip: () => Ui5DialogPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5DialogPublicApi
  destroyLayoutData: () => Ui5DialogPublicApi
  getAggregation: (name: Ui5DialogAggregationName, defaultForCreation?: unknown) => unknown
  setAggregation: (name: Ui5DialogAggregationName, value: unknown, suppressInvalidate?: boolean) => Ui5DialogPublicApi
  destroyAggregation: (name: Ui5DialogAggregationName, suppressInvalidate?: boolean) => Ui5DialogPublicApi
  getIcon: () => string | null
  setIcon: (value: string | null) => Ui5DialogPublicApi
  getShowHeader: () => boolean
  setShowHeader: (value: boolean) => Ui5DialogPublicApi
  getType: () => Ui5DialogType
  setType: (value: Ui5DialogType) => Ui5DialogPublicApi
  getState: () => Ui5DialogValueState
  setState: (value: Ui5DialogValueState) => Ui5DialogPublicApi
  getRole: () => Ui5DialogRole
  setRole: (value: Ui5DialogRole) => Ui5DialogPublicApi
  getStretchOnPhone: () => boolean
  setStretchOnPhone: (value: boolean) => Ui5DialogPublicApi
  getContentWidth: () => string | null
  setContentWidth: (value: string | null) => Ui5DialogPublicApi
  getContentHeight: () => string | null
  setContentHeight: (value: string | null) => Ui5DialogPublicApi
  getHorizontalScrolling: () => boolean
  setHorizontalScrolling: (value: boolean) => Ui5DialogPublicApi
  getVerticalScrolling: () => boolean
  setVerticalScrolling: (value: boolean) => Ui5DialogPublicApi
  getResizable: () => boolean
  setResizable: (value: boolean) => Ui5DialogPublicApi
  getDraggable: () => boolean
  setDraggable: (value: boolean) => Ui5DialogPublicApi
  getTitleAlignment: () => Ui5DialogTitleAlignment
  setTitleAlignment: (value: Ui5DialogTitleAlignment) => Ui5DialogPublicApi
  getShowFullScreenButton: () => boolean
  setShowFullScreenButton: (value: boolean) => Ui5DialogPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5DialogAssociationValue) => Ui5DialogPublicApi
  removeAriaLabelledBy: (value: Ui5DialogAssociationValue | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5DialogAssociationValue) => Ui5DialogPublicApi
  removeAriaDescribedBy: (value: Ui5DialogAssociationValue | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5DialogPublicApi
  getEscapeHandler: () => Ui5DialogEscapeHandler | null
  setEscapeHandler: (value: Ui5DialogEscapeHandler | null) => Ui5DialogPublicApi
  getCloseOnNavigation: () => boolean
  setCloseOnNavigation: (value: boolean) => Ui5DialogPublicApi
  getInitialFocus: () => string | null
  setInitialFocus: (value: Ui5DialogProps['initialFocus']) => Ui5DialogPublicApi
  getContent: () => VNodeChild[]
  addContent: (content: VNodeChild) => Ui5DialogPublicApi
  insertContent: (content: VNodeChild, index: number) => Ui5DialogPublicApi
  removeContent: (content: VNodeChild | number) => VNodeChild | null
  removeAllContent: () => VNodeChild[]
  destroyContent: () => Ui5DialogPublicApi
  indexOfContent: (content: VNodeChild) => number
  getButtons: () => Ui5DialogButton[]
  addButton: (button: Ui5DialogButton) => Ui5DialogPublicApi
  insertButton: (button: Ui5DialogButton, index: number) => Ui5DialogPublicApi
  removeButton: (button: Ui5DialogButton | number) => Ui5DialogButton | null
  removeAllButtons: () => Ui5DialogButton[]
  destroyButtons: () => Ui5DialogPublicApi
  indexOfButton: (button: Ui5DialogButton) => number
  getBeginButton: () => Ui5DialogButton | null
  setBeginButton: (button: Ui5DialogButton | null) => Ui5DialogPublicApi
  destroyBeginButton: () => Ui5DialogPublicApi
  getEndButton: () => Ui5DialogButton | null
  setEndButton: (button: Ui5DialogButton | null) => Ui5DialogPublicApi
  destroyEndButton: () => Ui5DialogPublicApi
  /** @deprecated Use getBeginButton(). */
  getLeftButton: () => string | null
  /** @deprecated Use setBeginButton(). */
  setLeftButton: (button: Ui5DialogButtonAssociationTarget) => Ui5DialogPublicApi
  /** @deprecated Use getEndButton(). */
  getRightButton: () => string | null
  /** @deprecated Use setEndButton(). */
  setRightButton: (button: Ui5DialogButtonAssociationTarget) => Ui5DialogPublicApi
  getFooter: () => VNodeChild | null
  setFooter: (footer: VNodeChild | null) => Ui5DialogPublicApi
  destroyFooter: () => Ui5DialogPublicApi
  getSubHeader: () => VNodeChild | null
  setSubHeader: (value: VNodeChild | null) => Ui5DialogPublicApi
  destroySubHeader: () => Ui5DialogPublicApi
  getCustomHeader: () => VNodeChild | null
  setCustomHeader: (value: VNodeChild | null) => Ui5DialogPublicApi
  destroyCustomHeader: () => Ui5DialogPublicApi
  getStretch: () => boolean
  setStretch: (value: boolean) => Ui5DialogPublicApi
  getOpen: () => boolean
  isOpen: () => boolean
  open: () => Ui5DialogPublicApi
  close: () => Ui5DialogPublicApi
  addStyleClass: (name: string) => Ui5DialogPublicApi
  removeStyleClass: (name: string) => Ui5DialogPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5DialogPublicApi
  attachBeforeOpen: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5DialogPublicApi
  detachBeforeOpen: (handler: Ui5DialogEventHandler, listener?: unknown) => Ui5DialogPublicApi
  fireBeforeOpen: (parameters?: { origin?: unknown }) => Ui5DialogPublicApi
  attachAfterOpen: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5DialogPublicApi
  detachAfterOpen: (handler: Ui5DialogEventHandler, listener?: unknown) => Ui5DialogPublicApi
  fireAfterOpen: (parameters?: { origin?: unknown }) => Ui5DialogPublicApi
  attachBeforeClose: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5DialogPublicApi
  detachBeforeClose: (handler: Ui5DialogEventHandler, listener?: unknown) => Ui5DialogPublicApi
  fireBeforeClose: (parameters?: { origin?: unknown }) => Ui5DialogPublicApi
  attachAfterClose: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5DialogPublicApi
  detachAfterClose: (handler: Ui5DialogEventHandler, listener?: unknown) => Ui5DialogPublicApi
  fireAfterClose: (parameters?: { origin?: unknown }) => Ui5DialogPublicApi
}

export type Ui5DialogPropertyName = 'visible' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds' | 'icon' | 'title' | 'showHeader' | 'type' | 'state' | 'role' | 'stretchOnPhone' | 'stretch' | 'contentWidth' | 'contentHeight' | 'horizontalScrolling' | 'verticalScrolling' | 'resizable' | 'draggable' | 'escapeHandler' | 'closeOnNavigation' | 'titleAlignment' | 'showFullScreenButton'
