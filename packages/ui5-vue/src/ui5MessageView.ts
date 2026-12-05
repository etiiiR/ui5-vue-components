import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5MessageType = 'Error' | 'Warning' | 'Success' | 'Information' | 'None'
export interface Ui5MessageViewItem {
  id: string
  getId?: () => string
  getMetadata?: () => { getName: () => string }
  getParent?: () => unknown
  setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown
  setModel?: (model: unknown, name?: string) => unknown
  setBindingContext?: (context: unknown, name?: string) => unknown
  getProperty?: (name: string) => unknown
  setProperty?: (name: string, value: unknown, suppressInvalidate?: boolean) => unknown
  getType?: () => string
  setType?: (type: string) => unknown
  getTitle?: () => string
  getSubtitle?: () => string | null
  getDescription?: () => string
  setDescription?: (description: string) => unknown
  getMarkupDescription?: () => boolean
  setMarkupDescription?: (value: boolean) => unknown
  getLongtextUrl?: () => string | null
  getCounter?: () => number | null
  getGroupName?: () => string
  getActiveTitle?: () => boolean
  getLink?: () => unknown
  _updateProperties?: (callback: () => void) => void
  clone?: (suffix?: string, localIds?: string[], options?: unknown) => unknown
  getAggregation?: (name: string) => unknown
  setAggregation?: (name: string, value: unknown, suppressInvalidate?: boolean) => unknown
  bindProperty?: (name: string, info: unknown) => unknown
  link?: unknown
  key?: string
  type?: Ui5MessageType
  title?: string
  subtitle?: string | null
  description?: string
  markupDescription?: boolean
  longtextUrl?: string | null
  counter?: number | null
  groupName?: string
  activeTitle?: boolean
  linkText?: string
}
export interface Ui5MessageItemBindingInfo {
  [key: string]: unknown
  path?: string
  model?: string
  template?: unknown
  factory?: (id: string, context: unknown) => unknown
  sorter?: unknown | unknown[]
  filters?: unknown | unknown[]
  parameters?: Record<string, unknown>
}
export type Ui5MessageTypeFilter = 'all' | 'error' | 'warning' | 'success' | 'information'
export interface Ui5MessageViewUrlValidationResult {
  allowed: boolean
  id: string | number
}
export interface Ui5MessageViewProps {
  id?: string
  visible?: boolean
  busy?: boolean
  blocked?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: 'Small' | 'Medium' | 'Large' | 'Auto' | 'Section'
  fieldGroupIds?: string | string[]
  preserveItemsOnUnmount?: boolean
  popover?: boolean
  collapsed?: boolean
  items?: Ui5MessageViewItem[]
  groupItems?: boolean
  showDetailsPageHeader?: boolean
  /** Internal: MessagePopover sets MessageView#_bShowCustomHeader (heading + close button custom header). */
  _showCustomHeader?: boolean
  /** Internal: MessagePopover keeps the SegmentedButton visible while not initially expanded. */
  _segmentedButtonAlwaysVisible?: boolean
  selectedItemId?: string | null
  messageTypeFilter?: Ui5MessageTypeFilter
  asyncDescriptionHandler?: ((config: { item: Ui5MessageViewItem, promise: { resolve: () => void, reject: (reason?: unknown) => void } }) => void) | null
  asyncURLHandler?: ((config: { url: string, id: string | number, promise: { resolve: (result: Ui5MessageViewUrlValidationResult) => void, reject: (reason?: unknown) => void } }) => void) | null
}
export type Ui5MessageViewEventType = 'afterOpen' | 'itemSelect' | 'listSelect' | 'longtextLoaded' | 'urlValidated' | 'activeTitlePress' | 'onClose' | 'validateFieldGroup' | 'modelContextChange' | 'validationSuccess' | 'validationError' | 'parseError' | 'formatError'
export interface Ui5MessageViewEvent {
  type: Ui5MessageViewEventType
  target: Ui5MessageViewPublicApi
  parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5MessageViewPublicApi
  getParameters: () => Readonly<Record<string, unknown>>
  getParameter: (name: string) => unknown
  preventDefault: () => void
  cancelBubble: () => void
  isDefaultPrevented: () => boolean
  isPropagationStopped: () => boolean
}
export type Ui5MessageViewEventHandler<TListener = unknown> = (this: TListener, event: Ui5MessageViewEvent, data?: unknown) => unknown
export type Ui5MessageViewEventAttachArguments<TListener = unknown>
  = | [handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener]
    | [data: unknown, handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener]
export interface Ui5MessageViewPublicApi extends Ui5ControlStyleClassApi<Ui5MessageViewPublicApi> {
  getId: () => string
  clone: (suffix?: string, localIds?: string[], options?: unknown) => import('vue').VNode
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getParent: () => unknown | null
  getOriginInfo: () => null
  getInterface: () => Ui5MessageViewPublicApi
  findAggregatedObjects: (recursive?: boolean, condition?: (child: unknown) => boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (child: unknown) => boolean) => unknown[]
  setParent: (parent: unknown | null, aggregationName?: string, suppressInvalidate?: boolean) => Ui5MessageViewPublicApi
  setModel: (model: unknown, name?: string) => Ui5MessageViewPublicApi
  getModel: (name?: string) => unknown
  getOwnModels: () => Record<string, unknown>
  hasModel: () => boolean
  setBindingContext: (context: unknown, name?: string) => Ui5MessageViewPublicApi
  getBindingContext: (name?: string) => unknown
  getObjectBinding: (name?: string) => unknown
  getElementBinding: (name?: string) => unknown
  getObjectBindingInfo: (name?: string) => Record<string, unknown> | undefined
  getObjectBindingPath: (name?: string) => unknown
  getBindingInfo: (name: string) => Record<string, unknown> | undefined
  bindObject: (info: string | Record<string, unknown>) => Ui5MessageViewPublicApi
  unbindObject: (name?: string) => Ui5MessageViewPublicApi
  bindElement: (info: string | Record<string, unknown>) => Ui5MessageViewPublicApi
  unbindElement: (name?: string) => Ui5MessageViewPublicApi
  bindContext: (info: string | Record<string, unknown>) => Ui5MessageViewPublicApi
  unbindContext: (name?: string) => Ui5MessageViewPublicApi
  getBinding: (name: string) => unknown
  getBindingPath: (name: string) => unknown
  bindProperty: (name: string, info: string | Record<string, unknown>) => Ui5MessageViewPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5MessageViewPublicApi
  isBound: (name: string) => boolean
  updateBindings: (updateAll?: boolean, modelName?: string) => void
  refreshDataState: () => Ui5MessageViewPublicApi
  bindAggregation: (name: string, info: string | Ui5MessageItemBindingInfo) => Ui5MessageViewPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5MessageViewPublicApi
  bindItems: (info: string | Ui5MessageItemBindingInfo) => Ui5MessageViewPublicApi
  unbindItems: (suppressReset?: boolean) => Ui5MessageViewPublicApi
  getRenderer: () => null
  getUIArea: () => null
  isActive: () => boolean
  rerender: () => Ui5MessageViewPublicApi
  invalidate: () => Ui5MessageViewPublicApi
  placeAt: (...args: unknown[]) => Ui5MessageViewPublicApi
  allowTextSelection: (allow?: boolean) => Ui5MessageViewPublicApi
  addEventDelegate: (delegate: unknown, listener?: unknown) => Ui5MessageViewPublicApi
  removeEventDelegate: (delegate: unknown) => Ui5MessageViewPublicApi
  attachBrowserEvent: (eventType: string, handler: EventListener, listener?: unknown) => Ui5MessageViewPublicApi
  detachBrowserEvent: (eventType: string, handler?: EventListener, listener?: unknown) => Ui5MessageViewPublicApi
  isFocusable: () => boolean
  getIdForLabel: () => string
  toString: () => string
  prop: {
    (name: string): unknown
    (name: string, value: unknown): Ui5MessageViewPublicApi
  }
  getProperty: (name: string) => unknown
  setProperty: (name: string, value: unknown) => Ui5MessageViewPublicApi
  resetProperty: (name: string) => Ui5MessageViewPublicApi
  isPropertyInitial: (name: string) => boolean
  applySettings: (settings: Record<string, unknown>) => Ui5MessageViewPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown
    (data: Record<string, unknown> | null): Ui5MessageViewPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5MessageViewPublicApi
  }
  getEventingParent: () => unknown | null
  setAssociation: (name: string, value: string | { getId: () => string } | null) => Ui5MessageViewPublicApi
  getAssociation: (name: string) => string | string[] | null
  addAssociation: (name: string, value: string | { getId: () => string }) => Ui5MessageViewPublicApi
  removeAssociation: (name: string, value: number | string | { getId: () => string }) => string | null
  removeAllAssociation: (name: string) => string[]
  hasListeners: (eventId: string) => boolean
  isDestroyed: () => boolean
  isDestroyStarted: () => boolean
  destroy: (suppressInvalidate?: boolean) => Ui5MessageViewPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5MessageViewPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5MessageViewPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5MessageViewPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5MessageViewPublicApi
  getBusyIndicatorSize: () => 'Small' | 'Medium' | 'Large' | 'Auto' | 'Section'
  setBusyIndicatorSize: (value: 'Small' | 'Medium' | 'Large' | 'Auto' | 'Section') => Ui5MessageViewPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string | string[] | null) => Ui5MessageViewPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  getControlsByFieldGroupId: (value?: string | string[]) => unknown[]
  getControlsByFieldGroup: (value?: string | string[]) => unknown[]
  getAccessibilityInfo: () => null
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5MessageViewPublicApi
  attachValidateFieldGroup: ((handler: Ui5MessageViewEventHandler) => Ui5MessageViewPublicApi) & ((data: unknown, handler: Ui5MessageViewEventHandler) => Ui5MessageViewPublicApi)
  detachValidateFieldGroup: (handler: Ui5MessageViewEventHandler) => Ui5MessageViewPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5MessageViewPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5MessageViewPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5MessageViewPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5MessageViewPublicApi
  destroyLayoutData: () => Ui5MessageViewPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5MessageViewPublicApi
  insertDependent: (value: unknown, index: number) => Ui5MessageViewPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: number | unknown) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5MessageViewPublicApi
  getCustomData: () => unknown[]
  addCustomData: (value: unknown) => Ui5MessageViewPublicApi
  insertCustomData: (value: unknown, index: number) => Ui5MessageViewPublicApi
  indexOfCustomData: (value: unknown) => number
  removeCustomData: (value: unknown | number) => unknown | null
  removeAllCustomData: () => unknown[]
  destroyCustomData: () => Ui5MessageViewPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5MessageViewPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5MessageViewPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5MessageViewPublicApi
  getFieldHelpDisplay: () => unknown | null
  setFieldHelpDisplay: (value: string | { getId: () => string } | null) => Ui5MessageViewPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5MessageViewPublicApi
  destroyAggregation: (name: string) => Ui5MessageViewPublicApi
  removeAggregation: (name: string, value: unknown, suppressInvalidate?: boolean) => unknown | null
  removeAllAggregation: (name: string, suppressInvalidate?: boolean) => unknown[]
  indexOfAggregation: (name: string, value: unknown) => number
  addAggregation: (name: string, value: unknown, suppressInvalidate?: boolean) => Ui5MessageViewPublicApi
  insertAggregation: (name: string, value: unknown, index: number, suppressInvalidate?: boolean) => Ui5MessageViewPublicApi
  getFocusDomRef: () => HTMLElement | null
  focus: () => Ui5MessageViewPublicApi
  getItems: () => Ui5MessageViewItem[]
  setItems: (items: Ui5MessageViewItem[]) => Ui5MessageViewPublicApi
  indexOfItem: (item: Ui5MessageViewItem) => number
  addItem: (item: Ui5MessageViewItem) => Ui5MessageViewPublicApi
  insertItem: (item: Ui5MessageViewItem, index: number) => Ui5MessageViewPublicApi
  removeItem: (item: Ui5MessageViewItem | string | number) => Ui5MessageViewItem | null
  removeAllItems: () => Ui5MessageViewItem[]
  destroyItems: () => Ui5MessageViewPublicApi
  getHeaderButton: () => unknown | null
  setHeaderButton: (button: unknown | null) => Ui5MessageViewPublicApi
  destroyHeaderButton: () => Ui5MessageViewPublicApi
  getGroupItems: () => boolean
  setGroupItems: (value: boolean) => Ui5MessageViewPublicApi
  getShowDetailsPageHeader: () => boolean
  setShowDetailsPageHeader: (value: boolean) => Ui5MessageViewPublicApi
  getAsyncDescriptionHandler: () => NonNullable<Ui5MessageViewProps['asyncDescriptionHandler']> | null
  setAsyncDescriptionHandler: (handler: Ui5MessageViewProps['asyncDescriptionHandler']) => Ui5MessageViewPublicApi
  getAsyncURLHandler: () => NonNullable<Ui5MessageViewProps['asyncURLHandler']> | null
  setAsyncURLHandler: (handler: Ui5MessageViewProps['asyncURLHandler']) => Ui5MessageViewPublicApi
  getSelectedItem: () => Ui5MessageViewItem | null
  navigateBack: () => Ui5MessageViewPublicApi
  setMessageTypeFilter: (filter: Ui5MessageTypeFilter) => Ui5MessageViewPublicApi
  getMessageTypeFilter: () => Ui5MessageTypeFilter
  fireItemSelect: (parameters: { item: Ui5MessageViewItem, messageTypeFilter: Ui5MessageTypeFilter | '' }) => Ui5MessageViewPublicApi
  fireListSelect: (parameters: { messageTypeFilter: Ui5MessageTypeFilter | '' }) => Ui5MessageViewPublicApi
  fireActiveTitlePress: (parameters: { item: Ui5MessageViewItem }) => Ui5MessageViewPublicApi
  fireLongtextLoaded: () => Ui5MessageViewPublicApi
  fireUrlValidated: () => Ui5MessageViewPublicApi
  fireOnClose: () => Ui5MessageViewPublicApi
  attachValidationSuccess: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachValidationSuccess: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5MessageViewPublicApi | boolean
  attachValidationError: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachValidationError: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5MessageViewPublicApi | boolean
  attachParseError: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachParseError: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5MessageViewPublicApi | boolean
  attachFormatError: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachFormatError: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5MessageViewPublicApi | boolean
  attachModelContextChange: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachModelContextChange: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  fireModelContextChange: (parameters?: Record<string, unknown>) => Ui5MessageViewPublicApi | boolean
  attachEvent: <TListener = unknown>(eventId: string, ...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  attachEventOnce: <TListener = unknown>(eventId: string, ...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachEvent: <TListener = unknown>(eventId: string, handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  fireEvent: (eventId: Ui5MessageViewEventType, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5MessageViewPublicApi | boolean
  attachAfterOpen: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachAfterOpen: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  fireAfterOpen: (parameters?: { openBy?: unknown }) => Ui5MessageViewPublicApi
  attachAfterOpenOnce: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  fireAfterOpenEvent: () => Ui5MessageViewPublicApi
  attachItemSelect: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachItemSelect: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  attachItemSelectOnce: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  fireItemSelectEvent: () => Ui5MessageViewPublicApi
  attachListSelect: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachListSelect: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  attachListSelectOnce: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  fireListSelectEvent: () => Ui5MessageViewPublicApi
  attachActiveTitlePress: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachActiveTitlePress: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  attachActiveTitlePressOnce: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  fireActiveTitlePressEvent: () => Ui5MessageViewPublicApi
  fireLongtextLoadedEvent: () => Ui5MessageViewPublicApi
  fireUrlValidatedEvent: () => Ui5MessageViewPublicApi
  fireOnCloseEvent: () => Ui5MessageViewPublicApi
  attachLongtextLoaded: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachLongtextLoaded: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  attachLongtextLoadedOnce: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  attachUrlValidated: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachUrlValidated: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  attachUrlValidatedOnce: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  attachOnClose: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
  detachOnClose: <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi
  attachOnCloseOnce: <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi
}
