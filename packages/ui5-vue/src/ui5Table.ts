import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { ODataMessage } from '@ui5-vue/odata/messages'
import type { ODataPropertyBinding, ODataV4DataAggregation } from '@ui5-vue/odata/model'
import type { ComputedRef, InjectionKey, VNodeChild } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5TreeTableSource } from './ui5TreeTable'

export type Ui5TableSelectionMode = 'None' | 'Single' | 'MultiToggle'
/** Focus request accepted by the table's UI5-compatible focus API. */
export interface Ui5TableFocusInfo extends FocusOptions {
  /** SAP message object used by Table to move focus to the first visible header. */
  targetInfo?: unknown
}
export type Ui5TableHorizontalAlign = 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5TableSortOrder = 'None' | 'Ascending' | 'Descending'
/** Text or a Vue render node supplied as the column's label aggregation. */
export type Ui5TableLabel = string | number | object | null
export type Ui5TableHeaderMenu = string | { getAriaHasPopupType?: () => string, getId?: () => string, openBy?: (element: HTMLElement) => void } | null
/** Content rendered in a header row; callers may provide Vue nodes or plain text. */
export type Ui5TableMultiLabel = unknown
export type Ui5TableHeaderSpan = number | number[] | string
export type Ui5TableSelectionBehavior = 'Row' | 'RowSelector' | 'RowOnly'
export type Ui5TableNavigationMode = 'Scrollbar' | 'Paginator'
export type Ui5TableVisibleRowCountMode = 'Fixed' | 'Auto' | 'Interactive'
export type Ui5TableBindingFilterType = 'Application' | 'Control' | 'ApplicationBound'

export function ui5TableLabelText(label: unknown): string {
  if (typeof label === 'string' || typeof label === 'number')
    return String(label)
  if (Array.isArray(label))
    return label.map(ui5TableLabelText).join('')
  if (!label || typeof label !== 'object')
    return ''

  const control = label as { getText?: () => unknown, text?: unknown, props?: { text?: unknown }, children?: unknown }
  const text = typeof control.getText === 'function' ? control.getText() : control.text ?? control.props?.text
  return text == null ? ui5TableLabelText(control.children) : ui5TableLabelText(text)
}

export interface Ui5TableBindingSorter {
  path: string
  descending?: boolean
}

export interface Ui5TableBindingFilter {
  path?: string
  operator?: string
  value1?: unknown
  value2?: unknown
  filters?: Ui5TableBindingFilter[]
  and?: boolean
  caseSensitive?: boolean
}

export interface Ui5TableBindingLike<Row extends Record<string, unknown> = Record<string, unknown>> {
  isA?: (type: string | string[]) => boolean
  attachChange?: (handler: () => void, listener?: unknown) => unknown
  detachChange?: (handler: () => void, listener?: unknown) => unknown
  destroy?: () => unknown
  getLength?: () => number
  isLengthFinal?: () => boolean
  contexts?: { value: Array<Ui5ModelBindingContext | undefined> }
  length?: { value?: number }
  getContexts?: (start?: number, length?: number, threshold?: number, keepCurrent?: boolean) => Array<Ui5ModelBindingContext | undefined>
  getAllCurrentContexts?: () => Array<Ui5ModelBindingContext | undefined>
  requestContexts?: (start?: number, length?: number) => Promise<Array<Ui5ModelBindingContext | Row>>
  getContextByIndex?: (index: number) => Ui5ModelBindingContext | null | undefined
  getPath?: () => string
  supportsAggregation?: boolean
  getAggregation?: () => ODataV4DataAggregation | undefined
  setAggregation?: (aggregation?: ODataV4DataAggregation) => unknown
  attachDataRequested?: (handler: () => void, listener?: unknown) => unknown
  detachDataRequested?: (handler: () => void, listener?: unknown) => unknown
  attachDataReceived?: (handler: () => void, listener?: unknown) => unknown
  detachDataReceived?: (handler: () => void, listener?: unknown) => unknown
  messages?: { value: ODataMessage[] }
  loading?: { value: boolean }
  messageFilterAvailable?: { value: boolean }
  error?: { value: Error | undefined }
  requestFilterForMessages?: (filter?: (message: ODataMessage) => boolean) => Promise<Ui5TableBindingFilter | null>
  applyMessageFilter?: (filter: Ui5TableBindingFilter) => Promise<unknown>
  clearMessageFilter?: () => Promise<unknown>
  sort?: (sorters?: Ui5TableBindingSorter[]) => unknown
  filter?: (filters?: Ui5TableBindingFilter[] | null, type?: Ui5TableBindingFilterType) => unknown
  applyQuery?: (sorters: Ui5TableBindingSorter[], filters?: Ui5TableBindingFilter[] | null, type?: Ui5TableBindingFilterType) => unknown
  refresh?: () => unknown
}

/** Vue setup adapter for a sap.ui.table plugin lifecycle. */
export interface Ui5TablePluginHost {
  toString?: () => string
  isA: (type: string | string[]) => boolean
  getSelectionMode: () => Ui5TableSelectionMode
  setSelectionModeFromPlugin: (mode: Ui5TableSelectionMode | 'Multi') => unknown
  getBinding: () => Ui5TableBindingLike | undefined
  getColumns: () => Ui5TableColumnDefinition[]
  getRows: () => Array<Record<string, unknown>>
  getRowCountConstraints: () => Ui5TableRowCountConstraints
  setRowCountConstraints: (constraints: Ui5TableRowCountConstraints) => void
  setHierarchySource?: (source?: Ui5TreeTableSource, previous?: Ui5TreeTableSource) => void
  setODataAggregationView?: (owner: object, view?: Ui5TableODataAggregationView) => void
}

export interface Ui5TableODataAggregationView {
  totals: readonly Record<string, unknown>[]
  totalLabel: string
  measures: ReadonlyMap<string, string | undefined>
  groupHeaderFormatter?: (context: Ui5ModelBindingContext | undefined, path: string) => string
}

/** Internal row-mode constraints that table plugins can apply to the visible row regions. */
export interface Ui5TableRowCountConstraints {
  fixedTop?: boolean
  fixedBottom?: boolean
}

/** Vue-side view of a bound table row passed to a SelectionPlugin adapter. */
export interface Ui5TablePluginRow {
  index: number
  row: Record<string, unknown>
  bindingContext: unknown
  getIndex: () => number
  getBindingContext: (modelName?: string) => unknown
}

/** Optional lifecycle hooks used when a plugin adapter is in a table's plugins aggregation. */
export interface Ui5TablePluginAdapter {
  type?: string
  id?: string
  isA?: (type: string) => boolean
  enabled?: boolean | Readonly<{ value: boolean }>
  showHeaderSelector?: boolean | Readonly<{ value: boolean }>
  getEnabled?: () => boolean
  isActive?: () => boolean
  setParent?: (parent: unknown) => unknown
  destroy?: () => unknown
  isApplicable?: (table: Ui5TablePluginHost) => boolean
  onActivate?: (table: Ui5TablePluginHost) => void
  onDeactivate?: (table: Ui5TablePluginHost) => void
  isSelected?: (row: Ui5TablePluginRow) => boolean
  getSelectableCount?: () => number
  getSelectedCount?: () => number
  setSelected?: (row: Ui5TablePluginRow, selected: boolean, config?: { range?: boolean }) => unknown
  selectAll?: () => unknown
  clearSelection?: () => unknown
  onHeaderSelectorPress?: () => unknown
  onKeyboardShortcut?: (type: 'toggle' | 'clear') => unknown
  attachSelectionChange?: (handler: () => void) => unknown
  detachSelectionChange?: (handler: () => void) => unknown
}

export interface Ui5TableRowModeBase {
  rowContentHeight?: number
  fixedTopRowCount?: number
  fixedBottomRowCount?: number
  setParent?: (parent: unknown) => unknown
  setModel?: (model: object | null, name?: string) => unknown
  setBindingContext?: (context: Ui5ModelBindingContext | null, modelName?: string) => unknown
  destroy?: () => unknown
}

export interface Ui5TableFixedRowMode extends Ui5TableRowModeBase {
  type: 'Fixed'
  rowCount?: number
  hideEmptyRows?: boolean
}

export interface Ui5TableAutoRowMode extends Ui5TableRowModeBase {
  type: 'Auto'
  minRowCount?: number
  maxRowCount?: number
  hideEmptyRows?: boolean
}

export interface Ui5TableInteractiveRowMode extends Ui5TableRowModeBase {
  type: 'Interactive'
  rowCount?: number
  minRowCount?: number
  maxRowCount?: number
}

export type Ui5TableRowMode = Ui5TableFixedRowMode | Ui5TableAutoRowMode | Ui5TableInteractiveRowMode
export type Ui5TableRowModeType = Ui5TableRowMode['type']

export type Ui5TableDropPosition = 'On' | 'Between' | 'OnOrBetween'
export type Ui5TableRelativeDropPosition = 'On' | 'Before' | 'After'

export interface Ui5TableDragDropRow<Row extends Record<string, unknown> = Record<string, unknown>> {
  row: Row
  index: number
  bindingContext?: Ui5ModelBindingContext
}

export interface Ui5TableDragStartEvent<Row extends Record<string, unknown> = Record<string, unknown>> {
  target: Ui5TableDragDropRow<Row>
  browserEvent: Event
}

export interface Ui5TableDropEvent<Row extends Record<string, unknown> = Record<string, unknown>> {
  draggedControl: Ui5TableDragDropRow<Row>
  droppedControl: Ui5TableDragDropRow<Row>
  dropPosition: Ui5TableRelativeDropPosition
  browserEvent: Event
  defaultPrevented: boolean
  preventDefault: () => void
}

/** Vue event adapter for sap.ui.core.dnd.DragDropInfo on the table's `rows` aggregation. */
export interface Ui5TableDragDropConfig<Row extends Record<string, unknown> = Record<string, unknown>> {
  sourceAggregation?: string | null
  targetAggregation?: string | null
  enabled?: boolean
  groupName?: string | null
  dropPosition?: Ui5TableDropPosition
  dropEffect?: 'Copy' | 'Link' | 'Move' | 'None'
  keyboardHandling?: boolean
  dragStart?: (event: Ui5TableDragStartEvent<Row>) => void
  dragEnd?: (event: Ui5TableDragStartEvent<Row>) => void
  dragEnter?: (event: Ui5TableDropEvent<Row>) => void
  dragOver?: (event: Ui5TableDropEvent<Row>) => void
  drop?: (event: Ui5TableDropEvent<Row>) => void
}

export interface Ui5TableContextMenu {
  setParent?: (parent: unknown) => unknown
  setModel?: (model: object | null, name?: string) => unknown
  destroy?: () => unknown
  setBindingContext?: (context: Ui5ModelBindingContext | undefined, modelName?: string) => unknown
  openAsContextMenu: (event: MouseEvent, opener: HTMLElement) => unknown
}

export interface Ui5BeforeOpenContextMenuEvent {
  rowIndex: number
  columnIndex: number | null
  contextMenu: Ui5TableContextMenu | null | undefined
  defaultPrevented: boolean
  preventDefault: () => void
}

export interface Ui5TableColumnActions {
  sort: (column: Ui5TableColumnDefinition, order: Ui5TableSortOrder, add?: boolean) => void
  filter: (column: Ui5TableColumnDefinition, value?: string | null) => void
  openColumnMenu: (column: Ui5TableColumnDefinition, menu?: unknown, beforeOpen?: (menu: unknown) => boolean) => boolean
  autoResize: (column: Ui5TableColumnDefinition) => void
  getIndex: (column: Ui5TableColumnDefinition) => number
  getParent: () => unknown
  isGroupingEnabled: () => boolean
  bubbleEvent: (eventId: string, event: Ui5TableColumnManagedObjectEvent) => void
}

export interface Ui5TableColumnMoveEvent {
  column: Ui5TableColumnDefinition
  newPos: number
  defaultPrevented: boolean
  preventDefault: () => void
}

export interface Ui5ColumnMenuOpenEvent {
  menu: unknown
  defaultPrevented: boolean
  preventDefault: () => void
}

export interface Ui5TableColumnManagedObjectEvent {
  readonly type: string
  readonly target: Ui5TableColumnApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5TableColumnApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  cancelBubble: () => void
  isDefaultPrevented: () => boolean
  isBubbleCanceled?: () => boolean
}

export interface Ui5TableCellContext<Row extends Record<string, unknown> = Record<string, unknown>> {
  row: Row
  index: number
  value: unknown
  bindingContext?: Ui5ModelBindingContext
  /** Get a cached, writable OData property binding for an editable cell. */
  getPropertyBinding?: (path: string) => ODataPropertyBinding
}

export interface Ui5TableCellClickEvent {
  cellControl: unknown
  cellDomRef: EventTarget | null
  rowIndex: number
  columnIndex: number
  columnId: string
  rowBindingContext: unknown
  defaultPrevented: boolean
  preventDefault: () => void
}

export interface Ui5TableCellContextMenuEvent {
  cellControl: unknown
  cellDomRef: EventTarget | null
  rowIndex: number
  columnIndex: number
  columnId: string
  rowBindingContext: unknown
  defaultPrevented: boolean
  preventDefault: () => void
}

export interface Ui5TablePasteEvent {
  data: string[][]
  defaultPrevented: boolean
  preventDefault: () => void
}

/** The context of a row template (rowActionTemplate, rowSettingsTemplate): the row data, its index and binding context. */
export interface Ui5TableRowSlotContext { row: Record<string, unknown>, index: number, bindingContext: unknown }

export interface Ui5TableColumnDefinition {
  id?: string
  property: string
  tooltip?: Ui5ElementTooltip
  /** Vue mapping for the Column template aggregation: a bound path or per-row control factory. */
  template?: string | ((context: Ui5TableCellContext) => VNodeChild) | null
  label?: Ui5TableLabel | null
  width?: string | null
  minWidth?: number
  flexible?: boolean
  resizable?: boolean
  hAlign?: Ui5TableHorizontalAlign
  sorted?: boolean
  sortOrder?: Ui5TableSortOrder
  sortProperty?: string | null
  filtered?: boolean
  filterProperty?: string | null
  filterValue?: string | null
  filterOperator?: string | null
  defaultFilterOperator?: string | null
  filterType?: unknown
  grouped?: boolean
  visible?: boolean
  name?: string | null
  showFilterMenuEntry?: boolean
  showSortMenuEntry?: boolean
  headerSpan?: Ui5TableHeaderSpan
  autoResizable?: boolean
  _action?: unknown
  multiLabels?: Ui5TableMultiLabel[]
  headerMenu?: Ui5TableHeaderMenu
  menu?: unknown
  cell?: (context: Ui5TableCellContext) => VNodeChild
  header?: () => VNodeChild
  creationCell?: (context: Ui5TableCellContext) => VNodeChild
}

export interface Ui5TableColumnCustomData {
  getKey?: () => string
  getValue?: () => unknown
  setValue?: (value: unknown) => unknown
  setWriteToDom?: (value: boolean) => unknown
  destroy?: () => unknown
  key?: string
  value?: unknown
  writeToDom?: boolean
  [name: string]: unknown
}

export type Ui5TableColumnManagedPropertyName = Exclude<keyof Ui5TableColumnDefinition, 'id' | 'property' | 'tooltip' | 'template' | 'label' | '_action' | 'multiLabels' | 'menu' | 'headerMenu' | 'cell' | 'header' | 'creationCell'>

export interface Ui5TableColumnManagedPropertyValues {
  width: string
  minWidth: number
  flexible: boolean
  resizable: boolean
  hAlign: Ui5TableHorizontalAlign
  sorted: boolean
  sortOrder: Ui5TableSortOrder
  sortProperty: string
  filtered: boolean
  filterProperty: string
  filterValue: string
  filterOperator: string
  defaultFilterOperator: string
  filterType: unknown
  grouped: boolean
  visible: boolean
  name: string
  showFilterMenuEntry: boolean
  showSortMenuEntry: boolean
  headerSpan: Ui5TableHeaderSpan
  autoResizable: boolean
}

type Ui5TableColumnPropertyUpdater = (property: keyof Ui5TableColumnDefinition, value: unknown) => void
const ui5TableColumnPropertyUpdaters = new WeakMap<Ui5TableColumnDefinition, Ui5TableColumnPropertyUpdater>()
type Ui5TableColumnMenuOpenHandler = (menu: unknown) => boolean
const ui5TableColumnMenuOpenHandlers = new WeakMap<Ui5TableColumnDefinition, Ui5TableColumnMenuOpenHandler>()
type Ui5TableHeaderMenuInstance = Exclude<Ui5TableHeaderMenu, string | null>
const ui5TableHeaderMenuInstances = new Map<string, { instance: Ui5TableHeaderMenuInstance, owners: Set<symbol> }>()

export function registerUi5TableHeaderMenuInstance(value: unknown) {
  if (typeof value !== 'object' || value === null || !('getId' in value) || typeof value.getId !== 'function')
    return () => {}

  const id = value.getId()
  const owner = Symbol(id)
  const existing = ui5TableHeaderMenuInstances.get(id)
  const entry = existing?.instance === value ? existing : { instance: value as Ui5TableHeaderMenuInstance, owners: new Set<symbol>() }
  entry.owners.add(owner)
  ui5TableHeaderMenuInstances.set(id, entry)
  return () => {
    if (ui5TableHeaderMenuInstances.get(id) !== entry)
      return
    entry.owners.delete(owner)
    if (entry.owners.size === 0)
      ui5TableHeaderMenuInstances.delete(id)
  }
}

export function resolveUi5TableHeaderMenu(value: unknown) {
  return typeof value === 'string' ? ui5TableHeaderMenuInstances.get(value)?.instance ?? value : value
}

export function registerUi5TableColumnPropertyUpdater(column: Ui5TableColumnDefinition, updater: Ui5TableColumnPropertyUpdater) {
  ui5TableColumnPropertyUpdaters.set(column, updater)
}

export function registerUi5TableColumnMenuOpenHandler(column: Ui5TableColumnDefinition, handler: Ui5TableColumnMenuOpenHandler) {
  ui5TableColumnMenuOpenHandlers.set(column, handler)
}

export function fireUi5TableColumnMenuOpen(column: Ui5TableColumnDefinition, menu: unknown) {
  return ui5TableColumnMenuOpenHandlers.get(column)?.(menu) ?? true
}

export function setUi5TableColumnProperty(column: Ui5TableColumnDefinition, property: keyof Ui5TableColumnDefinition, value: unknown) {
  const updater = ui5TableColumnPropertyUpdaters.get(column)
  if (updater)
    updater(property, value)
  else
    (column as unknown as Record<string, unknown>)[property] = value
}

export type Ui5TableColumnProps = Omit<Ui5TableColumnDefinition, 'cell' | 'header' | 'creationCell' | '_action'>

type Ui5TableColumnPropertyNames = Exclude<keyof Ui5TableColumnDefinition, 'id' | 'property' | 'tooltip' | 'template' | 'label' | '_action' | 'cell' | 'header' | 'creationCell' | 'multiLabels' | 'headerMenu'>
type Ui5TableColumnPropertyAccessorValue<Name extends Ui5TableColumnPropertyNames> = Name extends Ui5TableColumnManagedPropertyName
  ? Ui5TableColumnManagedPropertyValues[Name]
  : Ui5TableColumnDefinition[Name]
type Ui5TableColumnPropertyAccessorInput<Name extends Ui5TableColumnPropertyNames> = Name extends Ui5TableColumnManagedPropertyName
  ? Ui5TableColumnManagedPropertyValues[Name] | null | undefined
  : Ui5TableColumnDefinition[Name]
type Ui5TableColumnGeneratedPropertyApi = {
  [Name in Ui5TableColumnPropertyNames as `get${Capitalize<Name>}`]: () => Ui5TableColumnPropertyAccessorValue<Name>
} & {
  [Name in Ui5TableColumnPropertyNames as `set${Capitalize<Name>}`]: (value: Ui5TableColumnPropertyAccessorInput<Name>) => Ui5TableColumnApi
}

type Ui5TableColumnManagedEventName = 'formatError' | 'modelContextChange' | 'parseError' | 'validationError' | 'validationSuccess'
type Ui5TableColumnManagedEventApi = {
  [Name in Ui5TableColumnManagedEventName as `attach${Capitalize<Name>}`]: (handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown) => Ui5TableColumnApi
} & {
  [Name in Ui5TableColumnManagedEventName as `detach${Capitalize<Name>}`]: (handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown) => Ui5TableColumnApi
} & {
  [Name in Ui5TableColumnManagedEventName as `fire${Capitalize<Name>}`]: (parameters?: Record<string, unknown>) => Ui5TableColumnApi
}

export type Ui5TableColumnApi = Ui5TableColumnGeneratedPropertyApi & Ui5TableColumnManagedEventApi & {
  /** Creates a detached Vue column definition that can be added to a table. */
  clone: (idSuffix?: string, localIds?: string[], options?: { cloneChildren?: boolean, cloneBindings?: boolean }) => Ui5TableColumnDefinition
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5TableColumnApi
  addEventDelegate: (delegate: Record<string, unknown>, listener?: unknown) => Ui5TableColumnApi
  removeEventDelegate: (delegate: Record<string, unknown>) => Ui5TableColumnApi
  findAggregatedObjects: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  focus: (focusInfo?: { preventScroll?: boolean, targetInfo?: unknown }) => undefined
  isFocusable: () => boolean
  isDestroyed: () => boolean
  getOriginInfo: (propertyName?: string) => null
  getFieldHelpDisplay: () => unknown | null
  setFieldHelpDisplay: (value: unknown | null) => Ui5TableColumnApi
  destroy: () => Ui5TableColumnApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (values: Record<string, unknown> | null): Ui5TableColumnApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5TableColumnApi
  }
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5TableColumnApi
  destroyLayoutData: () => Ui5TableColumnApi
  getDependents: () => unknown[]
  setDependents: (values: unknown[]) => Ui5TableColumnApi
  addDependent: (value: unknown) => Ui5TableColumnApi
  insertDependent: (value: unknown, index: number) => Ui5TableColumnApi
  removeDependent: (value: unknown) => unknown | null
  removeAllDependents: () => unknown[]
  indexOfDependent: (value: unknown) => number
  destroyDependents: () => Ui5TableColumnApi
  getDragDropConfig: () => unknown[]
  setDragDropConfig: (values: unknown[]) => Ui5TableColumnApi
  addDragDropConfig: (value: unknown) => Ui5TableColumnApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5TableColumnApi
  removeDragDropConfig: (value: unknown) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  indexOfDragDropConfig: (value: unknown) => number
  destroyDragDropConfig: () => Ui5TableColumnApi
  bindProperty: (name: string, bindingInfo: Ui5BindingInput) => Ui5TableColumnApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5TableColumnApi
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5TableColumnApi
  unbindObject: (modelName?: string) => Ui5TableColumnApi
  bindContext: (bindingInfo: Ui5BindingInput) => Ui5TableColumnApi
  unbindContext: (modelName?: string) => Ui5TableColumnApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5TableColumnApi
  unbindElement: (modelName?: string) => Ui5TableColumnApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  bindAggregation: (name: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5TableColumnApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5TableColumnApi
  getBindingPath: (name: string) => string | undefined
  isBound: (name: string) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5TableColumnApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  getBindingContextPath: (modelName?: string) => string | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5TableColumnApi
  addAggregation: (name: string, value: unknown) => Ui5TableColumnApi
  addCustomData: (value: Ui5TableColumnCustomData) => Ui5TableColumnApi
  addMultiLabel: (label: Ui5TableMultiLabel) => Ui5TableColumnApi
  attachEvent: {
    (eventId: string, handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown): Ui5TableColumnApi
    (eventId: string, data: unknown, handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown): Ui5TableColumnApi
  }
  attachEventOnce: {
    (eventId: string, handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown): Ui5TableColumnApi
    (eventId: string, data: unknown, handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown): Ui5TableColumnApi
  }
  attachColumnMenuOpen: (handler: (event: Ui5ColumnMenuOpenEvent) => void, listener?: unknown) => Ui5TableColumnApi
  detachColumnMenuOpen: (handler: (event: Ui5ColumnMenuOpenEvent) => void, listener?: unknown) => Ui5TableColumnApi
  detachEvent: (eventId: string, handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown) => Ui5TableColumnApi
  fireColumnMenuOpen: (parameters?: { menu?: unknown }) => Ui5TableColumnApi
  fireEvent: {
    (eventId: string, parameters?: Record<string, unknown>, allowPreventDefault?: false, enableEventBubbling?: boolean): Ui5TableColumnApi
    (eventId: string, parameters: Record<string, unknown>, allowPreventDefault: true, enableEventBubbling?: boolean): boolean
    (eventId: string, allowPreventDefault?: false, enableEventBubbling?: boolean): Ui5TableColumnApi
    (eventId: string, allowPreventDefault: true, enableEventBubbling?: boolean): boolean
  }
  hasListeners: (eventId: string) => boolean
  destroyLabel: () => Ui5TableColumnApi
  destroyMenu: () => Ui5TableColumnApi
  destroyMultiLabels: () => Ui5TableColumnApi
  destroyCustomData: () => Ui5TableColumnApi
  destroyAggregation: (name: string) => Ui5TableColumnApi
  autoResize: () => void
  destroyCreationTemplate: () => Ui5TableColumnApi
  destroyTemplate: () => Ui5TableColumnApi
  filter: (value?: string | null) => void
  getCreationTemplate: () => Exclude<Ui5TableColumnDefinition['creationCell'], undefined> | null
  getFieldHelpInfo: () => { label: string }
  getAssociation: (name: 'headerMenu') => string | null
  getAggregation: (name: string, defaultValue?: unknown) => unknown
  getLabel: () => Ui5TableLabel | null
  setAssociation: (name: 'headerMenu', value: Ui5TableHeaderMenu) => Ui5TableColumnApi
  getHeaderMenu: () => string | null
  setHeaderMenu: (value: Ui5TableHeaderMenu) => Ui5TableColumnApi
  getId: () => string
  getInterface: () => Ui5TableColumnApi
  getIndex: () => number
  getMetadata: () => Ui5ManagedObjectMetadata
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  getProperty: <Property extends Ui5TableColumnManagedPropertyName>(name: Property) => Ui5TableColumnManagedPropertyValues[Property]
  getTemplate: () => Exclude<Ui5TableColumnDefinition['template'], undefined> | null
  isFilterableByMenu: () => boolean
  isGroupableByMenu: () => boolean
  isSortableByMenu: () => boolean
  isA: (typeName: string | string[]) => boolean
  openColumnMenu: (menu?: unknown) => Ui5TableColumnApi
  getMultiLabels: () => Ui5TableMultiLabel[]
  getMenu: () => unknown
  getParent: () => unknown
  setMenu: (menu: unknown) => Ui5TableColumnApi
  prop: ((propertyName: string) => unknown) & ((propertyName: string, value: unknown) => Ui5TableColumnApi)
  indexOfMultiLabel: (label: Ui5TableMultiLabel) => number
  indexOfAggregation: (name: string, value: unknown) => number
  insertAggregation: (name: string, value: unknown, index: number) => Ui5TableColumnApi
  insertMultiLabel: (label: Ui5TableMultiLabel, index: number) => Ui5TableColumnApi
  removeAggregation: (name: string, value: unknown) => unknown
  removeAllAggregation: (name: string) => unknown[]
  getCustomData: () => Ui5TableColumnCustomData[]
  insertCustomData: (value: Ui5TableColumnCustomData, index: number) => Ui5TableColumnApi
  indexOfCustomData: (value: Ui5TableColumnCustomData) => number
  removeCustomData: (value: Ui5TableColumnCustomData | number | string) => Ui5TableColumnCustomData | null
  removeAllCustomData: () => Ui5TableColumnCustomData[]
  removeAllMultiLabels: () => Ui5TableMultiLabel[]
  removeMultiLabel: (label: Ui5TableMultiLabel) => Ui5TableMultiLabel | null
  setDefaultFilterOperator: (value: string | null) => Ui5TableColumnApi
  setAggregation: (name: string, value: unknown) => Ui5TableColumnApi
  setFilterOperator: (value: string | null) => Ui5TableColumnApi
  setFilterType: (value: unknown) => Ui5TableColumnApi
  setFilterValue: (value: string) => Ui5TableColumnApi
  setLabel: (value: Ui5TableLabel | null) => Ui5TableColumnApi
  setProperty: <Property extends Ui5TableColumnManagedPropertyName>(name: Property, value: Ui5TableColumnManagedPropertyValues[Property] | null | undefined) => Ui5TableColumnApi
  setCreationTemplate: (value: Ui5TableColumnDefinition['creationCell'] | null) => Ui5TableColumnApi
  setTemplate: (value: Ui5TableColumnDefinition['template'] | null) => Ui5TableColumnApi
  setTooltip: (value: Ui5ElementTooltip) => Ui5TableColumnApi
  destroyTooltip: () => Ui5TableColumnApi
  setSortOrder: (value: Ui5TableSortOrder) => Ui5TableColumnApi
  setSorted: (value: boolean) => Ui5TableColumnApi
  setVisible: (value: boolean) => Ui5TableColumnApi
  shouldRender: () => boolean
  sort: (descending?: boolean, add?: boolean) => Ui5TableColumnApi
  toggleSort: () => void
  toString: () => string
}

export const ui5TableColumnRegistrationKey: InjectionKey<
  (column: ComputedRef<Ui5TableColumnDefinition>) => () => void
> = Symbol('ui5TableColumnRegistration')

export const ui5TableColumnApiKey: InjectionKey<Ui5TableColumnActions> = Symbol('ui5TableColumnApi')
