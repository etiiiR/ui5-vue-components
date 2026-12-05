import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5DialogPublicApi } from './ui5Dialog'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5VariantManagementTitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
export type Ui5VariantManagementBusyIndicatorSize = 'Auto' | 'Large' | 'Medium' | 'Small' | 'Section'

export interface Ui5VariantManagementItem {
  key: string
  text?: string | null
  title?: string | null
  visible?: boolean
  favorite?: boolean
  executeOnSelect?: boolean
  remove?: boolean
  rename?: boolean
  changeable?: boolean
  author?: string | null
  sharing?: string
  contexts?: Record<string, unknown>
}

export type Ui5VariantManagementItemTemplate = Partial<Record<keyof Ui5VariantManagementItem, string | ((row: Record<string, unknown>) => unknown)>>
  | ((row: Record<string, unknown>) => Ui5VariantManagementItem | null | undefined)
export interface Ui5VariantManagementBindingInfo extends Ui5BindingInfo {
  sorters?: unknown
  filters?: unknown
}
export type Ui5VariantManagementBindingInput = string | Ui5VariantManagementBindingInfo

/** Vue-facing adapter for the context component accepted by SAP's VariantManagement APIs. */
export interface Ui5VariantManagementRolesContextAdapter {
  getSelectedContexts: () => Record<string, unknown>
  setSelectedContexts: (contexts: Record<string, unknown>) => unknown
  hasErrorsAndShowErrorMessage: () => boolean
}
export interface Ui5VariantManagementRolesComponentContainer {
  getComponentInstance: () => Ui5VariantManagementRolesContextAdapter
}
export type Ui5VariantManagementRolesInput = Ui5VariantManagementRolesComponentContainer | Ui5VariantManagementRolesContextAdapter | PromiseLike<Ui5VariantManagementRolesComponentContainer | Ui5VariantManagementRolesContextAdapter>

export interface Ui5VariantManagementProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5VariantManagementBusyIndicatorSize
  fieldGroupIds?: string[]
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
  supportDefault?: boolean
  supportFavorites?: boolean
  supportApplyAutomatically?: boolean
  supportPublic?: boolean
  supportContexts?: boolean
  selectedKey?: string
  defaultKey?: string
  showSaveAs?: boolean
  creationAllowed?: boolean
  showFooter?: boolean
  modified?: boolean
  popoverTitle?: string
  inErrorState?: boolean
  _showAsText?: boolean
  _displayTextForExecuteOnSelectionForStandardVariant?: string
  _selectStategyForSameItem?: boolean
  _standardKey?: string
  dynamicVariantsLoadedCallback?: (() => void | Promise<unknown>) | null
  level?: Ui5VariantManagementTitleLevel
  titleStyle?: Ui5VariantManagementTitleLevel
  maxWidth?: string
  items?: Ui5VariantManagementItem[]
}

export interface Ui5VariantManagementEvent<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly type: 'select' | 'save' | 'cancel' | 'manage' | 'manageCancel'
  readonly target: Ui5VariantManagementPublicApi
  readonly parameters: Readonly<T>
  getId: () => Ui5VariantManagementEvent['type']
  getSource: () => Ui5VariantManagementPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<T>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5VariantManagementEventHandler = (event: Ui5VariantManagementEvent, data?: unknown) => void

export interface Ui5VariantManagementManagedObjectEvent {
  readonly type: string
  readonly target: Ui5VariantManagementPublicApi
  readonly parameters: Readonly<object>
  getId: () => string
  getSource: () => Ui5VariantManagementPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<object>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5VariantManagementManagedObjectEventHandler = (event: Ui5VariantManagementManagedObjectEvent, data?: unknown) => unknown

export interface Ui5VariantManagementValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5VariantManagementPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5VariantManagementPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5VariantManagementValidateFieldGroupEventHandler = (event: Ui5VariantManagementValidateFieldGroupEvent, data?: unknown) => void

export interface Ui5VariantManagementSaveParameters extends Record<string, unknown> {
  name: string
  overwrite: boolean
  key?: string | null
  execute?: boolean
  def?: boolean
  public?: boolean | undefined
  contexts?: Record<string, unknown> | undefined
  tile?: boolean
}

export type Ui5VariantManagementPropertyName = Exclude<keyof Ui5VariantManagementProps, 'id' | 'items' | 'tooltip' | 'layoutData' | 'selectedKey' | 'defaultKey' | 'modified' | 'showFooter' | 'popoverTitle' | '_showAsText' | '_displayTextForExecuteOnSelectionForStandardVariant'>
export type Ui5VariantManagementPropertyApi = {
  [Name in Ui5VariantManagementPropertyName as `get${Capitalize<Name>}`]: () => Ui5VariantManagementProps[Name]
} & {
  [Name in Ui5VariantManagementPropertyName as `set${Capitalize<Name>}`]: (value: Ui5VariantManagementProps[Name]) => Ui5VariantManagementPublicApi
}

export interface Ui5VariantManagementPublicApi extends Ui5VariantManagementPropertyApi {
  getId: () => string
  getParent: () => unknown
  getIdForLabel: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  focus: (options?: { preventScroll?: boolean, targetInfo?: unknown }) => void
  isFocusable: () => boolean
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (key: string, value: unknown, writeToDom?: boolean): Ui5VariantManagementPublicApi
    (values: Record<string, unknown> | null): Ui5VariantManagementPublicApi
  }
  prop: {
    (propertyName: string): unknown
    (propertyName: string, value: unknown): Ui5VariantManagementPublicApi
  }
  getInterface: () => Ui5VariantManagementPublicApi
  isDestroyed: () => boolean
  toString: () => string
  allowTextSelection: (allow: boolean) => Ui5VariantManagementPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  isBusy: () => boolean
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value?: string[]) => Ui5VariantManagementPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => void
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5VariantManagementPublicApi
  attachValidateFieldGroup: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5VariantManagementPublicApi
  detachValidateFieldGroup: (handler: Ui5VariantManagementValidateFieldGroupEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi
  attachEvent: ((eventId: string, handler: Ui5VariantManagementManagedObjectEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi) & ((eventId: string, data: unknown, handler: Ui5VariantManagementManagedObjectEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi)
  attachEventOnce: ((eventId: string, handler: Ui5VariantManagementManagedObjectEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi) & ((eventId: string, data: unknown, handler: Ui5VariantManagementManagedObjectEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi)
  detachEvent: (eventId: string, handler: Ui5VariantManagementManagedObjectEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5VariantManagementPublicApi | boolean
  hasListeners: (eventId: string) => boolean
  getTooltip: () => Ui5ElementTooltip
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5VariantManagementPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5VariantManagementPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5VariantManagementPublicApi
  unbindObject: (modelName?: string) => Ui5VariantManagementPublicApi
  bindContext: (bindingInfo: Ui5BindingInput) => Ui5VariantManagementPublicApi
  unbindContext: (modelName?: string) => Ui5VariantManagementPublicApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5VariantManagementPublicApi
  unbindElement: (modelName?: string) => Ui5VariantManagementPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  isBound: (name?: string) => boolean
  setTooltip: (value: Ui5ElementTooltip) => Ui5VariantManagementPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5VariantManagementPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5VariantManagementPublicApi
  destroyLayoutData: () => Ui5VariantManagementPublicApi
  getAggregation: (name: 'items' | 'tooltip' | 'layoutData') => unknown
  setAggregation: (name: 'items' | 'tooltip' | 'layoutData', value: unknown) => Ui5VariantManagementPublicApi
  destroyAggregation: (name: 'items' | 'tooltip' | 'layoutData') => Ui5VariantManagementPublicApi
  addStyleClass: (name: string) => Ui5VariantManagementPublicApi
  removeStyleClass: (name: string) => Ui5VariantManagementPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5VariantManagementPublicApi
  getItems: () => Ui5VariantManagementItem[]
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5VariantManagementBindingInfo | undefined
  bindItems: (binding: Ui5VariantManagementBindingInput, template?: Ui5VariantManagementItemTemplate, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => Ui5VariantManagementPublicApi
  bindAggregation: (name: string, binding: Ui5VariantManagementBindingInput, template?: Ui5VariantManagementItemTemplate) => Ui5VariantManagementPublicApi
  unbindItems: (suppressReset?: boolean) => Ui5VariantManagementPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5VariantManagementPublicApi
  addItem: (item: Ui5VariantManagementItem) => Ui5VariantManagementPublicApi
  insertItem: (item: Ui5VariantManagementItem, index: number) => Ui5VariantManagementPublicApi
  removeItem: (item: Ui5VariantManagementItem | string | number) => Ui5VariantManagementItem | null
  removeAllItems: () => Ui5VariantManagementItem[]
  destroyItems: () => Ui5VariantManagementPublicApi
  indexOfItem: (item: Ui5VariantManagementItem) => number
  getItemByKey: (key: string) => Ui5VariantManagementItem | null
  getSelectedKey: () => string
  setSelectedKey: (key: string) => Ui5VariantManagementPublicApi
  getCurrentVariantKey: () => string
  setCurrentVariantKey: (key: string) => void
  getSelectedVariantText: (key: string) => string
  getDesignMode: () => boolean
  setDesignMode: (value: boolean) => void
  setHasNoData: (value: boolean) => void
  getTitle: () => { getText?: () => string } | null
  refreshTitle: () => void
  getStandardVariantKey: () => string | null
  setStandardVariantKey: (key: string) => void
  getDefaultKey: () => string
  setDefaultKey: (key: string) => Ui5VariantManagementPublicApi
  getModified: () => boolean
  setModified: (modified: boolean) => Ui5VariantManagementPublicApi
  isOpen: () => boolean
  open: () => Ui5VariantManagementPublicApi
  openSaveAsDialog: (styleClassName?: string, rolesComponentContainer?: Ui5VariantManagementRolesInput) => void
  setShowAsText: (value: boolean) => Ui5VariantManagementPublicApi
  getShowAsText: () => boolean
  setShowFooter: (value: boolean) => Ui5VariantManagementPublicApi
  getShowFooter: () => boolean | undefined
  setPopoverTitle: (value: string) => Ui5VariantManagementPublicApi
  getPopoverTitle: () => string | undefined
  setDisplayTextForExecuteOnSelectionForStandardVariant: (value: string) => Ui5VariantManagementPublicApi
  getDisplayTextForExecuteOnSelectionForStandardVariant: () => string
  openManagementDialog: (createAlways?: boolean, styleClass?: string, rolesComponentContainer?: Ui5VariantManagementRolesInput) => void
  getManageDialog: () => Ui5DialogPublicApi | null
  destroyManageDialog: () => void
  saveCurrent: () => Ui5VariantManagementPublicApi
  close: () => Ui5VariantManagementPublicApi
  getOverflowToolbarConfig: () => { canOverflow: false, invalidationEvents: Array<'save' | 'manage' | 'select'> }
  getProperty: (name: string) => unknown
  setProperty: (name: string, value: unknown) => Ui5VariantManagementPublicApi
  attachSave: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5VariantManagementPublicApi
  detachSave: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi
  fireSave: (parameters?: Partial<Ui5VariantManagementSaveParameters>) => Ui5VariantManagementPublicApi
  attachCancel: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5VariantManagementPublicApi
  detachCancel: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi
  fireCancel: (parameters?: Record<string, never>) => Ui5VariantManagementPublicApi
  attachManageCancel: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5VariantManagementPublicApi
  detachManageCancel: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi
  fireManageCancel: (parameters?: Record<string, never>) => Ui5VariantManagementPublicApi
  attachManage: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5VariantManagementPublicApi
  detachManage: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi
  fireManage: (parameters?: Record<string, unknown>) => Ui5VariantManagementPublicApi
  attachSelect: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5VariantManagementPublicApi
  detachSelect: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => Ui5VariantManagementPublicApi
  fireSelect: (parameters?: { key?: string }) => Ui5VariantManagementPublicApi
}
