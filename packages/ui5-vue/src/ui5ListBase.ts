import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ListMode = 'None' | 'SingleSelect' | 'SingleSelectLeft' | 'SingleSelectMaster' | 'MultiSelect' | 'Delete'
export type Ui5ListSeparators = 'All' | 'Inner' | 'None' | 'Between'
export type Ui5ListSwipeDirection = 'LeftToRight' | 'RightToLeft' | 'BeginToEnd' | 'EndToBegin' | 'Both'
export type Ui5ListSticky = 'HeaderToolbar' | 'InfoToolbar' | 'ColumnHeaders' | 'GroupHeaders'
export type Ui5ListGrowingDirection = 'Upwards' | 'Downwards'
export type Ui5ListHeaderLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
export type Ui5ListHeaderDesign = 'Standard' | 'Plain'
export type Ui5ListKeyboardMode = 'Navigation' | 'Edit'
export type Ui5ListMultiSelectMode = 'Default' | 'ClearAll' | 'SelectAll'
export type Ui5ListNoData = string | VNode | null
export type Ui5ListToolbar = VNode | null
export interface Ui5ListContextMenu {
  openAsContextMenu: (event: MouseEvent, opener: Ui5ListBaseItem) => void
  setBindingContext?: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => unknown
  getParent?: () => unknown
  setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown
  destroy?: () => unknown
}
export type Ui5ListModel = Ui5ModelInstance & {
  getContext?: (path: string) => Ui5ModelBindingContext
}
export interface Ui5ListItem {
  id: string
  title?: string
  description?: string
  selected?: boolean
  enabled?: boolean
  visible?: boolean
  unread?: boolean
  type?: string
  contextPath?: string
  [key: string]: unknown
}
export interface Ui5ListBaseItemControl {
  getId: () => string
  getVisible: () => boolean
  getParent?: () => unknown
  setParent?: (parent: unknown) => unknown
  isGroupHeader?: () => boolean
  getSelected: () => boolean
  setSelected: (selected: boolean) => unknown
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  getBindingContextPath: (modelName?: string) => string | undefined
  getEffectiveType: () => string
  isSelectable: () => boolean
}
export type Ui5ListBaseItem = Ui5ListItem | Ui5ListBaseItemControl
export type Ui5AssociationTarget = string | { getId: () => string }
export interface Ui5ListBaseProps {
  id?: string
  inset?: boolean
  headerText?: string | null
  headerToolbar?: Ui5ListToolbar
  infoToolbar?: Ui5ListToolbar
  headerLevel?: Ui5ListHeaderLevel
  headerDesign?: Ui5ListHeaderDesign
  footerText?: string | null
  mode?: Ui5ListMode
  width?: string
  includeItemInSelection?: boolean
  showUnread?: boolean
  noDataText?: string | null
  noData?: Ui5ListNoData
  showNoData?: boolean
  enableBusyIndicator?: boolean
  modeAnimationOn?: boolean
  showSeparators?: Ui5ListSeparators
  swipeDirection?: Ui5ListSwipeDirection
  swipeContent?: unknown
  contextMenu?: Ui5ListContextMenu | null
  growing?: boolean
  growingThreshold?: number
  growingTriggerText?: string | null
  growingScrollToLoad?: boolean
  growingDirection?: Ui5ListGrowingDirection
  rememberSelections?: boolean
  keyboardMode?: Ui5ListKeyboardMode
  sticky?: Ui5ListSticky[]
  multiSelectMode?: Ui5ListMultiSelectMode
  itemActionCount?: number
  formsMode?: boolean
  items?: Ui5ListItem[]
  selectedKeys?: string[]
  busy?: boolean
  /** @deprecated since OpenUI5 1.69; blocked controls are unsuitable for keyboard navigation. */
  blocked?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  visible?: boolean
  ariaLabelledBy?: string[]
  fieldHelpDisplay?: Ui5AssociationTarget | null
  fieldGroupIds?: string[]
  tooltip?: Ui5ElementTooltip
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: object | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
}
export type Ui5ListBaseEventType = 'toggleOpenState' | 'select' | 'selectionChange' | 'delete' | 'swipe' | 'growingStarted' | 'growingFinished' | 'itemPress' | 'beforeOpenContextMenu' | 'itemActionPress' | 'updateStarted' | 'updateFinished' | 'validateFieldGroup' | 'validationSuccess' | 'validationError' | 'parseError' | 'formatError' | 'modelContextChange'
export interface Ui5ListBaseEvent {
  type: Ui5ListBaseEventType
  target: Ui5ListBasePublicApi
  parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5ListBasePublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export type Ui5ListBaseEventHandler = (event: Ui5ListBaseEvent, data?: unknown) => unknown
export type Ui5EventProviderAttach = ((eventId: string, handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi) & ((eventId: string, data: unknown, handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi)
export type Ui5NamedEventAttach = ((handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi) & ((data: unknown, handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi)
export interface Ui5ManagedObjectBindingEventParameters {
  element: unknown
  property: string
  type?: unknown
  newValue?: unknown
  oldValue?: unknown
  message?: string
}
export interface Ui5ListBasePublicApi {
  getId: (suffix?: string) => string
  applySettings: (settings: Record<string, unknown>, scope?: unknown) => Ui5ListBasePublicApi
  isDestroyed: () => boolean
  getInterface: () => Ui5ListBasePublicApi
  getOriginInfo: (propertyName: string) => { source: string, locale: string } | null
  toString: () => string
  prop: {
    (name: string): unknown
    (name: string, value: unknown): Ui5ListBasePublicApi | undefined
  }
  getIdForLabel: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5ListBasePublicApi
  focus: (options?: FocusOptions & { targetInfo?: unknown }) => void
  isFocusable: () => boolean
  getParent: () => unknown | null
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => unknown
  destroy: (suppressInvalidate?: boolean) => void
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: string) => unknown
  setProperty: (name: string, value: unknown, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  resetProperty: (name: string, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  addStyleClass: (styleClass: string) => Ui5ListBasePublicApi
  removeStyleClass: (styleClass: string) => Ui5ListBasePublicApi
  toggleStyleClass: (styleClass: string, add?: boolean) => Ui5ListBasePublicApi
  hasStyleClass: (styleClass: string) => boolean
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5ListBasePublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5ListBasePublicApi
  attachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5ListBasePublicApi
  detachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5ListBasePublicApi
  findAggregatedObjects: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5ListBasePublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5ListBasePublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  bindProperty: (propertyName: string, bindingInfo: Ui5BindingInput) => Ui5ListBasePublicApi
  unbindProperty: (propertyName: string, suppressReset?: boolean) => Ui5ListBasePublicApi
  bindAggregation: (aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5ListBasePublicApi
  unbindAggregation: (aggregationName: string, suppressReset?: boolean) => Ui5ListBasePublicApi
  bindItems: (bindingInfo: Ui5BindingInput, template?: unknown) => Ui5ListBasePublicApi
  unbindItems: (suppressReset?: boolean) => Ui5ListBasePublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  getBindingPath: (name: string) => string | undefined
  isBound: (name?: string) => boolean
  getAggregation: (name: string, defaultForCreation?: unknown) => unknown
  setAggregation: (name: string, value: unknown, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  addAggregation: (name: string, value: unknown, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  insertAggregation: (name: string, value: unknown, index: number, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  removeAggregation: (name: string, valueOrIndex: unknown, suppressInvalidate?: boolean) => unknown
  removeAllAggregation: (name: string, suppressInvalidate?: boolean) => unknown[]
  destroyAggregation: (name: string, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  _removeChild: (child: unknown, aggregationName: string, suppressInvalidate?: boolean) => void
  indexOfAggregation: (name: string, value: unknown) => number
  getAssociation: (name: string, defaultForCreation?: null | string[]) => string | string[] | null
  setAssociation: (name: string, value: Ui5AssociationTarget | Ui5AssociationTarget[] | null, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  addAssociation: (name: string, value: Ui5AssociationTarget, suppressInvalidate?: boolean) => Ui5ListBasePublicApi
  removeAssociation: (name: string, valueOrIndex: string | number | Ui5AssociationTarget, suppressInvalidate?: boolean) => string | null
  removeAllAssociation: (name: string, suppressInvalidate?: boolean) => string[]
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5ListBasePublicApi
  unbindObject: (modelName?: string) => Ui5ListBasePublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  /** @deprecated since OpenUI5 1.11.1; use bindObject. */
  bindContext: (bindingInfo: Ui5BindingInput) => Ui5ListBasePublicApi
  /** @deprecated since OpenUI5 1.11.1; use unbindObject. */
  unbindContext: (modelName?: string) => Ui5ListBasePublicApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5ListBasePublicApi
  unbindElement: (modelName?: string) => Ui5ListBasePublicApi
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getContextMenu: () => Ui5ListContextMenu | null
  setContextMenu: (contextMenu: Ui5ListContextMenu | null) => Ui5ListBasePublicApi
  destroyContextMenu: () => Ui5ListBasePublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5ListBasePublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (data: Record<string, unknown> | null): Ui5ListBasePublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5ListBasePublicApi
  }
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5ListBasePublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5ListBasePublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5ListBasePublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5ListBasePublicApi
  destroyLayoutData: () => Ui5ListBasePublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5ListBasePublicApi
  insertDependent: (value: unknown, index: number) => Ui5ListBasePublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5ListBasePublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5ListBasePublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5ListBasePublicApi
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  indexOfDragDropConfig: (value: unknown) => number
  destroyDragDropConfig: () => Ui5ListBasePublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (target: Ui5AssociationTarget) => Ui5ListBasePublicApi
  removeAriaLabelledBy: (targetOrIndex: Ui5AssociationTarget | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5AssociationTarget | null) => Ui5ListBasePublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  triggerValidateFieldGroup: (ids: string[]) => void
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5ListBasePublicApi
  attachEvent: Ui5EventProviderAttach
  attachEventOnce: Ui5EventProviderAttach
  detachEvent: (eventId: string, handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi
  attachValidationSuccess: Ui5NamedEventAttach
  detachValidationSuccess: (handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi
  fireValidationSuccess: (parameters: Ui5ManagedObjectBindingEventParameters) => Ui5ListBasePublicApi
  attachValidationError: Ui5NamedEventAttach
  detachValidationError: (handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi
  fireValidationError: (parameters: Ui5ManagedObjectBindingEventParameters) => Ui5ListBasePublicApi
  attachParseError: Ui5NamedEventAttach
  detachParseError: (handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi
  fireParseError: (parameters: Ui5ManagedObjectBindingEventParameters) => Ui5ListBasePublicApi
  attachFormatError: Ui5NamedEventAttach
  detachFormatError: (handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi
  fireFormatError: (parameters: Ui5ManagedObjectBindingEventParameters) => Ui5ListBasePublicApi
  attachModelContextChange: Ui5NamedEventAttach
  detachModelContextChange: (handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi
  fireModelContextChange: (parameters?: Record<string, never>) => Ui5ListBasePublicApi
  attachSelect: ((handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi) & ((data: unknown, handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi)
  detachSelect: (handler: Ui5ListBaseEventHandler, listener?: unknown) => Ui5ListBasePublicApi
  fireSelect: (parameters: Record<string, unknown>) => Ui5ListBasePublicApi
  attachSelectionChange: Ui5ListBasePublicApi['attachSelect']
  detachSelectionChange: Ui5ListBasePublicApi['detachSelect']
  fireSelectionChange: Ui5ListBasePublicApi['fireSelect']
  attachDelete: Ui5ListBasePublicApi['attachSelect']
  detachDelete: Ui5ListBasePublicApi['detachSelect']
  fireDelete: Ui5ListBasePublicApi['fireSelect']
  attachSwipe: Ui5ListBasePublicApi['attachSelect']
  detachSwipe: Ui5ListBasePublicApi['detachSelect']
  fireSwipe: Ui5ListBasePublicApi['fireSelect']
  attachGrowingStarted: Ui5ListBasePublicApi['attachSelect']
  detachGrowingStarted: Ui5ListBasePublicApi['detachSelect']
  fireGrowingStarted: Ui5ListBasePublicApi['fireSelect']
  attachGrowingFinished: Ui5ListBasePublicApi['attachSelect']
  detachGrowingFinished: Ui5ListBasePublicApi['detachSelect']
  fireGrowingFinished: Ui5ListBasePublicApi['fireSelect']
  attachItemPress: Ui5ListBasePublicApi['attachSelect']
  detachItemPress: Ui5ListBasePublicApi['detachSelect']
  fireItemPress: Ui5ListBasePublicApi['fireSelect']
  attachBeforeOpenContextMenu: Ui5ListBasePublicApi['attachSelect']
  detachBeforeOpenContextMenu: Ui5ListBasePublicApi['detachSelect']
  fireBeforeOpenContextMenu: Ui5ListBasePublicApi['fireSelect']
  attachItemActionPress: Ui5ListBasePublicApi['attachSelect']
  detachItemActionPress: Ui5ListBasePublicApi['detachSelect']
  fireItemActionPress: Ui5ListBasePublicApi['fireSelect']
  attachUpdateStarted: Ui5ListBasePublicApi['attachSelect']
  detachUpdateStarted: Ui5ListBasePublicApi['detachSelect']
  fireUpdateStarted: Ui5ListBasePublicApi['fireSelect']
  attachUpdateFinished: Ui5ListBasePublicApi['attachSelect']
  detachUpdateFinished: Ui5ListBasePublicApi['detachSelect']
  fireUpdateFinished: Ui5ListBasePublicApi['fireSelect']
  attachValidateFieldGroup: Ui5ListBasePublicApi['attachSelect']
  detachValidateFieldGroup: Ui5ListBasePublicApi['detachSelect']
  getItems: () => Ui5ListBaseItem[]
  addItem: (item: Ui5ListItem) => Ui5ListBasePublicApi
  insertItem: (item: Ui5ListItem, index: number) => Ui5ListBasePublicApi
  removeItem: (item: Ui5ListBaseItem | number | string) => Ui5ListBaseItem | null
  removeAllItems: () => Ui5ListBaseItem[]
  destroyItems: () => Ui5ListBasePublicApi
  indexOfItem: (item: Ui5ListBaseItem) => number
  getSelectedItem: () => Ui5ListBaseItem | null
  getSelectedItems: () => Ui5ListBaseItem[]
  getSelectedContexts: (all?: boolean) => Ui5ModelBindingContext[]
  getSelectedContextPaths: (all?: boolean) => string[]
  setSelectedContextPaths: (paths?: string[]) => void
  getRememberSelections: () => boolean
  setRememberSelections: (remember: boolean) => Ui5ListBasePublicApi
  getIncludeItemInSelection: () => boolean
  setIncludeItemInSelection: (value: boolean) => Ui5ListBasePublicApi
  getModeAnimationOn: () => boolean
  setModeAnimationOn: (value: boolean) => Ui5ListBasePublicApi
  setSelectedItem: (item: Ui5ListBaseItem, selected?: boolean, fireEvent?: boolean) => Ui5ListBasePublicApi
  setSelectedItemById: (id: string, selected?: boolean) => Ui5ListBasePublicApi
  removeSelections: (all?: boolean, fireEvent?: boolean) => Ui5ListBasePublicApi
  selectAll: (fireEvent?: boolean) => Ui5ListBasePublicApi
  getGrowingInfo: () => { actual: number, total: number } | null
  requestItems: (items?: number) => void
  scrollToIndex: (index: number) => Promise<void>
  getAccessibilityStates: () => string
  getAccessibilityType: () => string
  getAccessibilityInfo: () => { description: string, focusable: boolean }
  allowTextSelection: (allow: boolean) => Ui5ListBasePublicApi
  getInset: () => boolean
  setInset: (value: boolean) => Ui5ListBasePublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5ListBasePublicApi
  getHeaderText: () => string | null
  setHeaderText: (value: string | null) => Ui5ListBasePublicApi
  getHeaderLevel: () => Ui5ListHeaderLevel
  setHeaderLevel: (value: Ui5ListHeaderLevel) => Ui5ListBasePublicApi
  getHeaderDesign: () => Ui5ListHeaderDesign
  setHeaderDesign: (value: Ui5ListHeaderDesign) => Ui5ListBasePublicApi
  getKeyboardMode: () => Ui5ListKeyboardMode
  setKeyboardMode: (value: Ui5ListKeyboardMode) => Ui5ListBasePublicApi
  getFormsMode: () => boolean
  setFormsMode: (value: boolean) => Ui5ListBasePublicApi
  getMultiSelectMode: () => Ui5ListMultiSelectMode
  setMultiSelectMode: (value: Ui5ListMultiSelectMode) => Ui5ListBasePublicApi
  getFooterText: () => string | null
  setFooterText: (value: string | null) => Ui5ListBasePublicApi
  getMode: () => Ui5ListMode
  setMode: (mode: Ui5ListMode | null) => Ui5ListBasePublicApi
  getGrowing: () => boolean
  setGrowing: (growing: boolean) => Ui5ListBasePublicApi
  getGrowingThreshold: () => number
  setGrowingThreshold: (threshold: number | null) => Ui5ListBasePublicApi
  getGrowingTriggerText: () => string | null
  setGrowingTriggerText: (text: string | null) => Ui5ListBasePublicApi
  getGrowingScrollToLoad: () => boolean
  setGrowingScrollToLoad: (value: boolean) => Ui5ListBasePublicApi
  getGrowingDirection: () => Ui5ListGrowingDirection
  setGrowingDirection: (value: Ui5ListGrowingDirection) => Ui5ListBasePublicApi
  getShowUnread: () => boolean
  setShowUnread: (show: boolean) => Ui5ListBasePublicApi
  getEnableBusyIndicator: () => boolean
  setEnableBusyIndicator: (enabled: boolean) => Ui5ListBasePublicApi
  getBusy: () => boolean
  isBusy: () => boolean
  setBusy: (busy: boolean, busySection?: string) => Ui5ListBasePublicApi
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (delay: number) => Ui5ListBasePublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (size: Ui5BusyIndicatorSize) => Ui5ListBasePublicApi
  getVisible: () => boolean
  setVisible: (visible: boolean) => Ui5ListBasePublicApi
  /** @deprecated since OpenUI5 1.69. */
  getBlocked: () => boolean
  /** @deprecated and restricted in OpenUI5 1.69. */
  setBlocked: (blocked: boolean, blockedSection?: string) => Ui5ListBasePublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (tooltip: Ui5ElementTooltip) => Ui5ListBasePublicApi
  destroyTooltip: () => Ui5ListBasePublicApi
  getShowNoData: () => boolean
  setShowNoData: (show: boolean) => Ui5ListBasePublicApi
  getShowSeparators: () => Ui5ListSeparators
  setShowSeparators: (separators: Ui5ListSeparators) => Ui5ListBasePublicApi
  getNoDataText: (checkBusy?: boolean) => string
  setNoDataText: (text: string | null) => Ui5ListBasePublicApi
  getNoData: () => Ui5ListNoData
  setNoData: (noData: Ui5ListNoData) => Ui5ListBasePublicApi
  destroyNoData: () => Ui5ListBasePublicApi
  getHeaderToolbar: () => Ui5ListToolbar
  setHeaderToolbar: (toolbar: Ui5ListToolbar) => Ui5ListBasePublicApi
  destroyHeaderToolbar: () => Ui5ListBasePublicApi
  getInfoToolbar: () => Ui5ListToolbar
  setInfoToolbar: (toolbar: Ui5ListToolbar) => Ui5ListBasePublicApi
  destroyInfoToolbar: () => Ui5ListBasePublicApi
  getItemActionCount: () => number
  bUseActionsForNavigation: boolean
  setItemActionCount: (count: number) => Ui5ListBasePublicApi
  getFocusDomRef: () => HTMLElement | null
  getItemsContainerDomRef: () => HTMLElement | null
  getVisibleItems: () => Ui5ListBaseItem[]
  getSize: () => number
  getSticky: () => Ui5ListSticky[]
  setSticky: (sticky: Ui5ListSticky[] | null) => Ui5ListBasePublicApi
  getSwipeDirection: () => Ui5ListSwipeDirection
  setSwipeDirection: (direction: Ui5ListSwipeDirection) => Ui5ListBasePublicApi
  getSwipeContent: () => unknown
  setSwipeContent: (content: unknown) => Ui5ListBasePublicApi
  destroySwipeContent: () => Ui5ListBasePublicApi
  getSwipedItem: () => Ui5ListBaseItem | null
  swipeOut: (callback?: (item: Ui5ListBaseItem | null, content: unknown) => void) => Ui5ListBasePublicApi
}
