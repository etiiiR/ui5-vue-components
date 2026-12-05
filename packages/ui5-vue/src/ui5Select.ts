import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5ManagedObjectEventHandler, Ui5ValueState } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5SelectEvent {
  readonly type: 'change' | 'liveChange' | 'beforeOpen' | 'validateFieldGroup'
  readonly target: Ui5SelectPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5SelectPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5SelectEventHandler = (event: Ui5SelectEvent, data?: unknown) => unknown

export interface Ui5SelectChangeEventParameters {
  selectedItem?: Ui5SelectItem | null
  previousSelectedItem?: Ui5SelectItem | null
}

export interface Ui5SelectLiveChangeEventParameters {
  selectedItem?: Ui5SelectItem | null
}

export interface Ui5SelectValidateFieldGroupEventParameters {
  fieldGroupIds: string[]
}

export interface Ui5SelectFieldGroupControlHandle {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFieldGroupIds: () => string[]
  checkFieldGroupIds: (ids?: string | string[]) => boolean
}

export type Ui5SelectAssociationValue = string | { getId: () => string }

export interface Ui5SelectSeparatorItem {
  id?: string
  key?: string
  text: string
  type: 'Separator'
}

export type Ui5SelectItem = string | Ui5SelectSeparatorItem | {
  id?: string
  key: string
  text: string
  additionalText?: string
  disabled?: boolean
  /** Style class of the item's picker list entry (Element#addStyleClass on the sap.ui.core.Item). */
  styleClass?: string
  type?: undefined
}

/** Vue-side item template used by Select list bindings. String fields name a property path in each row. */
export type Ui5SelectItemTemplate = Partial<Record<'id' | 'key' | 'text' | 'additionalText' | 'disabled', string | ((row: Record<string, unknown>) => unknown)>>
  | ((row: Record<string, unknown>) => Ui5SelectItem | null | undefined)
export interface Ui5SelectBindingInfo extends Ui5BindingInfo {
  startIndex?: number
  length?: number
  sorter?: unknown
  sorters?: unknown
  filters?: unknown
  boundFilters?: unknown
}
export type Ui5SelectBindingInput = string | Ui5SelectBindingInfo

export interface Ui5SelectPropertyValues {
  visible: boolean
  blocked: boolean
  busy: boolean
  busyIndicatorDelay: number
  busyIndicatorSize: Ui5BusyIndicatorSize
  name: string
  enabled: boolean
  editable: boolean
  width: string
  maxWidth: string
  icon: string
  tooltip: string
  type: Ui5SelectType
  autoAdjustWidth: boolean
  textAlign: Ui5SelectTextAlign
  textDirection: Ui5SelectTextDirection
  valueState: Ui5ValueState
  valueStateText: string
  showSecondaryValues: boolean
  resetOnMissingKey: boolean
  forceSelection: boolean
  wrapItemsText: boolean
  columnRatio: Ui5SelectColumnRatio
  required: boolean
  twoColumnSeparator: Ui5SelectTwoColumnSeparator
  fieldGroupIds: string[]
}

export interface Ui5SelectManagedPropertyValues extends Ui5SelectPropertyValues {
  selectedKey: string
  selectedItemId: string
}

export interface Ui5SelectOverflowToolbarControl {
  getType: () => Ui5SelectType
  setType: (value: Ui5SelectType) => Ui5SelectPublicApi
}

export interface Ui5SelectOverflowToolbarConfig {
  canOverflow: true
  autoCloseEvents: ['change']
  invalidationEvents: ['_itemTextChange']
  propsUnrelatedToSize: Array<'enabled' | 'selectedKey' | 'selectedItemId'>
  onBeforeEnterOverflow: (select: Ui5SelectOverflowToolbarControl) => void
  onAfterExitOverflow: (select: Ui5SelectOverflowToolbarControl) => void
}

/** Values accepted by the inherited sap.ui.core.Element customData aggregation. */
export interface Ui5SelectCustomData {
  key?: string
  value?: unknown
  writeToDom?: boolean
  getKey?: () => string
  getValue?: () => unknown
  getWriteToDom?: () => boolean
  getId?: () => string
  setValue?: (value: unknown) => unknown
  setWriteToDom?: (value: boolean) => unknown
  destroy?: () => unknown
}

export interface Ui5SelectPublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (typeName: string | string[]) => boolean
  getOriginInfo: (propertyName: string) => { source: string, locale: string } | null
  getInterface: () => Ui5SelectPublicApi
  getParent: () => unknown
  isDestroyed: () => boolean
  toString: () => string
  applySettings: (settings: Record<string, unknown>) => Ui5SelectPublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => unknown
  destroy: () => void
  findElements: (recursive?: boolean, predicate?: (object: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findAggregatedObjects: (recursive?: boolean, predicate?: (object: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  placeAt: (reference: string | Element, position?: 'first' | 'last' | 'only' | number) => Ui5SelectPublicApi
  allowTextSelection: (allow: boolean) => Ui5SelectPublicApi
  isFocusable: () => boolean
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5SelectPublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5SelectPublicApi
  attachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5SelectPublicApi
  detachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5SelectPublicApi
  attachEvent: ((eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  attachEventOnce: ((eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachEvent: (eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5SelectPublicApi | boolean
  attachFormatError: ((handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachFormatError: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireFormatError: (parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5SelectPublicApi | boolean
  attachModelContextChange: ((handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachModelContextChange: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireModelContextChange: (parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5SelectPublicApi | boolean
  attachParseError: ((handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachParseError: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireParseError: (parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5SelectPublicApi | boolean
  attachValidationError: ((handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachValidationError: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireValidationError: (parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5SelectPublicApi | boolean
  attachValidationSuccess: ((handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachValidationSuccess: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5SelectPublicApi | boolean
  getControlsByFieldGroup: (ids?: string | string[]) => Ui5SelectFieldGroupControlHandle[]
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: string | { getId: () => string } | null) => Ui5SelectPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5SelectPublicApi
  insertDependent: (value: unknown, index: number) => Ui5SelectPublicApi
  removeDependent: (value: unknown) => unknown | null
  removeAllDependents: () => unknown[]
  indexOfDependent: (value: unknown) => number
  destroyDependents: () => Ui5SelectPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5SelectPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5SelectPublicApi
  removeDragDropConfig: (value: unknown) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  indexOfDragDropConfig: (value: unknown) => number
  destroyDragDropConfig: () => Ui5SelectPublicApi
  getAssociation: (name: string, defaultForCreation?: null | string[]) => Ui5SelectAssociationValue | string[] | null
  setAssociation: (name: string, value: string | { getId: () => string } | Array<string | { getId: () => string }> | null) => Ui5SelectPublicApi
  addAssociation: (name: string, value: string | { getId: () => string }) => Ui5SelectPublicApi
  removeAssociation: (name: string, value: string | { getId: () => string } | number) => string | null
  removeAllAssociation: (name: string) => string[]
  getAggregation: (name: string, defaultForCreation?: unknown) => unknown
  setAggregation: (name: string, value: unknown) => Ui5SelectPublicApi
  addAggregation: (name: string, value: unknown) => Ui5SelectPublicApi
  insertAggregation: (name: string, value: unknown, index: number) => Ui5SelectPublicApi
  removeAggregation: (name: string, value: unknown) => unknown | null
  removeAllAggregation: (name: string) => unknown[]
  destroyAggregation: (name: string) => Ui5SelectPublicApi
  indexOfAggregation: (name: string, value: unknown) => number
  prop: (name: string, ...values: [unknown] | []) => unknown
  bindProperty: (name: string, info: Ui5SelectBindingInput) => Ui5SelectPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5SelectPublicApi
  bindObject: (info: Ui5SelectBindingInput) => Ui5SelectPublicApi
  unbindObject: (modelName?: string) => Ui5SelectPublicApi
  bindContext: (info: Ui5SelectBindingInput) => Ui5SelectPublicApi
  unbindContext: (modelName?: string) => Ui5SelectPublicApi
  bindElement: (info: Ui5SelectBindingInput) => Ui5SelectPublicApi
  unbindElement: (modelName?: string) => Ui5SelectPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getProperty: <Property extends keyof Ui5SelectManagedPropertyValues>(name: Property) => Ui5SelectManagedPropertyValues[Property]
  setProperty: <Property extends keyof Ui5SelectManagedPropertyValues>(name: Property, value: Ui5SelectManagedPropertyValues[Property]) => Ui5SelectPublicApi
  addStyleClass: (styleClass: string, suppressRerendering?: boolean) => Ui5SelectPublicApi
  removeStyleClass: (styleClass: string, suppressRerendering?: boolean) => Ui5SelectPublicApi
  toggleStyleClass: (styleClass: string, add?: boolean) => Ui5SelectPublicApi
  hasStyleClass: (styleClass: string) => boolean
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5SelectPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5SelectFieldGroupControlHandle[]
  triggerValidateFieldGroup: (ids: string[]) => void
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5SelectAssociationValue) => Ui5SelectPublicApi
  removeAriaLabelledBy: (value: Ui5SelectAssociationValue | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getCustomData: () => Ui5SelectCustomData[]
  addCustomData: (value: Ui5SelectCustomData | null | undefined) => Ui5SelectPublicApi
  insertCustomData: (value: Ui5SelectCustomData | null | undefined, index: number) => Ui5SelectPublicApi
  removeCustomData: (value: number | string | Ui5SelectCustomData) => Ui5SelectCustomData | null
  removeAllCustomData: () => Ui5SelectCustomData[]
  indexOfCustomData: (value: Ui5SelectCustomData) => number
  destroyCustomData: () => Ui5SelectPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (values: Record<string, unknown> | null): Ui5SelectPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5SelectPublicApi
  }
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5SelectPublicApi
  destroyLayoutData: () => Ui5SelectPublicApi
  attachChange: ((handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachChange: (handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireChange: (parameters?: Ui5SelectChangeEventParameters) => Ui5SelectPublicApi
  attachLiveChange: ((handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachLiveChange: (handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireLiveChange: (parameters?: Ui5SelectLiveChangeEventParameters) => Ui5SelectPublicApi
  attachBeforeOpen: ((handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachBeforeOpen: (handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireBeforeOpen: () => Ui5SelectPublicApi
  attachValidateFieldGroup: ((handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi) & ((data: unknown, handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi)
  detachValidateFieldGroup: (handler: Ui5SelectEventHandler, listener?: unknown) => Ui5SelectPublicApi
  fireValidateFieldGroup: (parameters: Ui5SelectValidateFieldGroupEventParameters) => Ui5SelectPublicApi
  getName: () => string
  setName: (value: string) => Ui5SelectPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5SelectPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5SelectPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5SelectPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5SelectPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5SelectPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5SelectPublicApi
  getEditable: () => boolean
  setEditable: (value: boolean) => Ui5SelectPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5SelectPublicApi
  getMaxWidth: () => string
  setMaxWidth: (value: string) => Ui5SelectPublicApi
  getIcon: () => string
  setIcon: (value: string) => Ui5SelectPublicApi
  getTooltip: () => string
  setTooltip: (value: string) => Ui5SelectPublicApi
  getTooltip_AsString: () => string
  getTooltip_Text: () => string | null
  destroyTooltip: () => Ui5SelectPublicApi
  getType: () => Ui5SelectType
  setType: (value: Ui5SelectType) => Ui5SelectPublicApi
  getAutoAdjustWidth: () => boolean
  setAutoAdjustWidth: (value: boolean) => Ui5SelectPublicApi
  getTextAlign: () => Ui5SelectTextAlign
  setTextAlign: (value: Ui5SelectTextAlign) => Ui5SelectPublicApi
  getTextDirection: () => Ui5SelectTextDirection
  setTextDirection: (value: Ui5SelectTextDirection) => Ui5SelectPublicApi
  getValueState: () => Ui5ValueState
  setValueState: (value: Ui5ValueState) => Ui5SelectPublicApi
  getValueStateText: () => string
  setValueStateText: (value: string) => Ui5SelectPublicApi
  getShowSecondaryValues: () => boolean
  setShowSecondaryValues: (value: boolean) => Ui5SelectPublicApi
  getResetOnMissingKey: () => boolean
  setResetOnMissingKey: (value: boolean) => Ui5SelectPublicApi
  getForceSelection: () => boolean
  setForceSelection: (value: boolean) => Ui5SelectPublicApi
  getWrapItemsText: () => boolean
  setWrapItemsText: (value: boolean) => Ui5SelectPublicApi
  getColumnRatio: () => Ui5SelectColumnRatio
  setColumnRatio: (value: Ui5SelectColumnRatio) => Ui5SelectPublicApi
  getRequired: () => boolean
  setRequired: (value: boolean) => Ui5SelectPublicApi
  getTwoColumnSeparator: () => Ui5SelectTwoColumnSeparator
  setTwoColumnSeparator: (value: Ui5SelectTwoColumnSeparator) => Ui5SelectPublicApi
  getOverflowToolbarConfig: () => Ui5SelectOverflowToolbarConfig
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getPopupAnchorDomRef: () => HTMLElement | null
  getDomRefForValueStateMessage: () => HTMLElement | null
  getIdForLabel: () => string
  getLabels: () => Element[]
  getAccessibilityInfo: () => {
    role: 'button' | 'combobox'
    focusable: boolean
    enabled: boolean
    readonly: boolean | undefined
    type: string
    description?: string
  }
  getItems: () => Ui5SelectItem[]
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5SelectPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5SelectPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5SelectBindingInfo | undefined
  isBound: (name: string) => boolean
  bindItems: (bindingInfo: Ui5SelectBindingInput, template?: Ui5SelectItemTemplate, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => Ui5SelectPublicApi
  bindAggregation: (aggregationName: string, bindingInfo: Ui5SelectBindingInput, template?: Ui5SelectItemTemplate) => Ui5SelectPublicApi
  unbindItems: (suppressReset?: boolean) => Ui5SelectPublicApi
  unbindAggregation: (aggregationName: string, suppressReset?: boolean) => Ui5SelectPublicApi
  hasContent: () => boolean
  getVisibleItems: () => Ui5SelectItem[]
  getItemAt: (index: number) => Ui5SelectItem | null
  indexOfItem: (item: Ui5SelectItem) => number
  getItemByKey: (key: string) => Ui5SelectItem | null
  getFirstItem: () => Ui5SelectItem | null
  getLastItem: () => Ui5SelectItem | null
  getEnabledItems: (items?: Ui5SelectItem[]) => Ui5SelectItem[]
  getSelectableItems: () => Ui5SelectItem[]
  searchNextItemByText: (text: string) => Ui5SelectItem | null
  getDefaultSelectedItem: () => Ui5SelectItem | null
  isItemSelected: (item: Ui5SelectItem | null | undefined) => boolean
  selectNextSelectableItem: () => Ui5SelectItem | undefined
  getSelectedItem: () => Ui5SelectItem | null
  getSelectedKey: () => string
  getSelectedItemId: () => string
  getSelectedIndex: () => number
  setSelectedItem: (item: string | Ui5SelectItem | null) => Ui5SelectPublicApi
  setSelectedKey: (key: string) => Ui5SelectPublicApi
  setSelectedItemId: (id: string) => Ui5SelectPublicApi
  findItem: (property: string, value: string) => Ui5SelectItem | null
  clearSelection: () => Ui5SelectPublicApi
  open: () => Ui5SelectPublicApi
  close: () => Ui5SelectPublicApi
  toggleOpenState: () => Ui5SelectPublicApi
  isOpen: () => boolean
  focus: () => void
  getOpenArea: () => HTMLElement | null
  isOpenArea: (element: HTMLElement | null | undefined) => boolean
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'selectedKey'
  getFormObservingProperties: () => ['selectedKey']
  getFormRenderAsControl: () => false
  hasLabelableHTMLElement: () => true
  addItem: (item: Ui5SelectItem | null | undefined) => Ui5SelectPublicApi
  insertItem: (item: Ui5SelectItem | null | undefined, index: number) => Ui5SelectPublicApi
  removeItem: (item: number | string | Ui5SelectItem) => Ui5SelectItem | null
  removeAllItems: () => Ui5SelectItem[]
  destroyItems: () => Ui5SelectPublicApi
  addItemGroup: (group: { text?: string, key?: string }, header?: Ui5SelectSeparatorItem, suppressInvalidate?: boolean) => Ui5SelectSeparatorItem
}

export type Ui5SelectColumnRatio = `${number}:${number}`
export type Ui5SelectType = 'Default' | 'IconOnly'
export type Ui5SelectTwoColumnSeparator = 'Dash' | 'Bullet' | 'VerticalLine'

export type Ui5SelectTextAlign = 'Initial' | 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5SelectTextDirection = 'Inherit' | 'LTR' | 'RTL'
