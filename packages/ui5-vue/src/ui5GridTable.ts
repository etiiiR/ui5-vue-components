import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode, VNodeChild } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5ManagedObjectEventHandler } from './ui5InputBase'
import type { Ui5BeforeOpenContextMenuEvent, Ui5TableBindingLike, Ui5TableCellClickEvent, Ui5TableCellContextMenuEvent, Ui5TableColumnDefinition, Ui5TableColumnMoveEvent, Ui5TableContextMenu, Ui5TableDragDropConfig, Ui5TableFocusInfo, Ui5TableNavigationMode, Ui5TablePasteEvent, Ui5TablePluginAdapter, Ui5TableRowMode, Ui5TableRowModeType, Ui5TableSelectionBehavior, Ui5TableSelectionMode, Ui5TableSortOrder, Ui5TableVisibleRowCountMode } from './ui5Table'
import type { Ui5TableClipboardPlugins } from './ui5TableClipboard'
import type { Ui5TreeTableKey, Ui5TreeTableToggleEvent } from './ui5TreeTable'

/**
 * The public contract of Ui5GridTable (sap.ui.table.Table): its props, events, rows and exposed API.
 * The component exposes its API under this type, so the package declarations name it instead of inlining a
 * self-referencing object type.
 */
export interface Ui5GridTableProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  fieldGroupIds?: string[]
  rows?: Array<Record<string, unknown>>
  binding?: Ui5TableBindingLike
  bindingContexts?: Ui5ModelBindingContext[]
  columnDefinitions?: Ui5TableColumnDefinition[]
  model?: object
  rowsPath?: string
  rowKey?: string
  width?: string
  height?: string
  rowHeight?: number | null
  columnHeaderHeight?: number | null
  columnHeaderVisible?: boolean
  visibleRowCount?: number
  firstVisibleRow?: number
  selectionMode?: Ui5TableSelectionMode | 'Multi'
  selectionBehavior?: Ui5TableSelectionBehavior
  selectedIndex?: number
  editable?: boolean
  navigationMode?: Ui5TableNavigationMode
  threshold?: number
  scrollThreshold?: number
  showScrollHandle?: 'Default' | 'On' | 'Off'
  enableColumnReordering?: boolean
  enableGrouping?: boolean
  showColumnVisibilityMenu?: boolean
  showNoData?: boolean
  visibleRowCountMode?: Ui5TableVisibleRowCountMode
  minAutoRowCount?: number
  fixedColumnCount?: number
  fixedRowCount?: number
  fixedBottomRowCount?: number
  enableColumnFreeze?: boolean
  enableCellFilter?: boolean
  showOverlay?: boolean
  enableSelectAll?: boolean
  enableCustomFilter?: boolean
  enableBusyIndicator?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  rowActionCount?: number
  alternateRowColors?: boolean
  title?: VNodeChild | null
  footer?: VNodeChild | null
  toolbar?: VNodeChild
  extension?: VNodeChild
  noData?: VNodeChild | null
  rowMode?: Ui5TableRowMode | Ui5TableRowModeType | null
  creationRow?: VNodeChild | null
  rowActionTemplate?: ((context: { row: Record<string, unknown>, index: number, bindingContext: unknown }) => VNodeChild) | null
  rowSettingsTemplate?: ((context: { row: Record<string, unknown>, index: number, bindingContext: unknown }) => { class?: Record<string, boolean> | string | string[], highlight?: string, highlightText?: string, navigated?: boolean } | undefined) | null
  groupBy?: string | Ui5TableColumnDefinition | null
  tooltip?: Ui5ElementTooltip
  contextMenu?: Ui5TableContextMenu | null
  groupHeaderRowContextMenu?: Ui5TableContextMenu | null
  dragDropConfig?: Ui5TableDragDropConfig[]
  clipboardPlugins?: Ui5TableClipboardPlugins
  plugins?: Ui5TablePluginAdapter[]
  ariaLabelledBy?: string[]
}

export interface Ui5GridTableEventMap {
  'validateFieldGroup': [fieldGroupIds: string[]]
  'selectionChange': [rows: Array<Record<string, unknown>>, indices: number[]]
  'rowSelectionChange': [event: { rowIndex: number, rowContext: Ui5ModelBindingContext | null, rowIndices: number[], selectAll: boolean, userInteraction: boolean }]
  'columnSelect': [event: { column: Ui5TableColumnDefinition, defaultPrevented: boolean, preventDefault: () => void }]
  'columnResize': [event: { column: Ui5TableColumnDefinition, width: string, defaultPrevented: boolean, preventDefault: () => void }]
  'columnMove': [event: Ui5TableColumnMoveEvent]
  'sort': [event: { column?: Ui5TableColumnDefinition, sortOrder: Ui5TableSortOrder, columnAdded: boolean, defaultPrevented: boolean, preventDefault: () => void }]
  'filter': [event: { column: Ui5TableColumnDefinition, value: string, defaultPrevented: boolean, preventDefault: () => void }]
  'group': [event: { column: Ui5TableColumnDefinition, groupedColumns: string[], type: 'group', defaultPrevented: boolean, preventDefault: () => void }]
  'columnVisibility': [event: { column: Ui5TableColumnDefinition, newVisible: boolean, defaultPrevented: boolean, preventDefault: () => void }]
  'cellClick': [event: Ui5TableCellClickEvent]
  'cellContextmenu': [event: Ui5TableCellContextMenuEvent]
  'beforeOpenContextMenu': [event: Ui5BeforeOpenContextMenuEvent]
  'columnFreeze': [event: { column: Ui5TableColumnDefinition, defaultPrevented: boolean, preventDefault: () => void }]
  'customFilter': [event: { column: Ui5TableColumnDefinition, value?: string }]
  'firstVisibleRowChanged': [event: { firstVisibleRow: number }]
  'busyStateChanged': [event: { busy: boolean }]
  'paste': [event: Ui5TablePasteEvent]
  'hierarchyToggle': [event: Ui5TreeTableToggleEvent]
  'hierarchyLoadError': [event: { key?: Ui5TreeTableKey, error: unknown }]
  'pasteText': [text: string]
  'rowsUpdated': [event: Record<string, never>]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:fieldGroupIds': [value: string[]]
  'update:width': [value: string]
  'update:rowHeight': [value: number | null]
  'update:columnHeaderHeight': [value: number | null]
  'update:columnHeaderVisible': [value: boolean]
  'update:selectionBehavior': [value: Ui5TableSelectionBehavior]
  'update:editable': [value: boolean]
  'update:showScrollHandle': [value: 'Default' | 'On' | 'Off']
  'update:enableColumnReordering': [value: boolean]
  'update:showColumnVisibilityMenu': [value: boolean]
  'update:showNoData': [value: boolean]
  'update:enableColumnFreeze': [value: boolean]
  'update:enableCellFilter': [value: boolean]
  'update:enableSelectAll': [value: boolean]
  'update:enableCustomFilter': [value: boolean]
  'update:alternateRowColors': [value: boolean]
  'update:firstVisibleRow': [index: number]
  'update:selectedIndex': [index: number]
  'update:selectionMode': [mode: Ui5TableSelectionMode]
  'update:navigationMode': [mode: Ui5TableNavigationMode]
  'update:threshold': [threshold: number]
  'update:scrollThreshold': [threshold: number]
  'update:busy': [busy: boolean]
  'update:busyIndicatorDelay': [delay: number]
  'update:busyIndicatorSize': [size: Ui5BusyIndicatorSize]
  'update:title': [title: VNodeChild | null]
  'update:footer': [footer: VNodeChild | null]
  'update:toolbar': [toolbar: VNodeChild]
  'update:extension': [extension: VNodeChild]
  'update:tooltip': [tooltip: Ui5ElementTooltip]
  'update:visibleRowCount': [count: number]
  'update:visibleRowCountMode': [mode: Ui5TableVisibleRowCountMode]
  'update:minAutoRowCount': [count: number]
  'update:fixedColumnCount': [count: number]
  'update:fixedRowCount': [count: number]
  'update:fixedBottomRowCount': [count: number]
  'update:enableGrouping': [enabled: boolean]
  'update:enableBusyIndicator': [enabled: boolean]
  'update:showOverlay': [shown: boolean]
  'update:noData': [text: VNodeChild | null]
  'update:rowActionCount': [count: number]
  'update:rowMode': [mode: Ui5TableRowMode | Ui5TableRowModeType | null]
  'update:binding': [binding: Ui5TableBindingLike | undefined]
  'update:groupBy': [column: string | Ui5TableColumnDefinition | null]
  'update:contextMenu': [contextMenu: Ui5TableContextMenu | null]
  'update:groupHeaderRowContextMenu': [contextMenu: Ui5TableContextMenu | null]
  'update:plugins': [plugins: Ui5TablePluginAdapter[]]
  'update:dragDropConfig': [configs: Ui5TableDragDropConfig[]]
  'update:ariaLabelledBy': [ids: string[]]
  'update:creationRow': [value: VNodeChild | null]
  'update:rowActionTemplate': [value: ((context: { row: Record<string, unknown>, index: number, bindingContext: unknown }) => VNodeChild) | null]
  'update:rowSettingsTemplate': [value: Exclude<Ui5GridTableProps['rowSettingsTemplate'], undefined>]
}
export type Ui5GridTableEventListeners = {
  [Event in keyof Ui5GridTableEventMap as `on${Capitalize<Event & string>}`]?: (...args: Ui5GridTableEventMap[Event]) => unknown
}

export interface Ui5GridTableRowRef {
  getBindingContext(modelName?: string): Ui5ModelBindingContext | null
  getCells(): HTMLElement[]
  getDomRef(): HTMLTableRowElement | null
  getId(): string
  getIndex(): number
  getTable(): Ui5GridTablePublicApi | null
}

export interface Ui5GridTablePublicApiMethods {
  applySettings(settings: Record<string, unknown> | null | undefined, scope?: unknown): Ui5GridTablePublicApi
  bindProperty(name: string, bindingInfo: Ui5BindingInput): Ui5GridTablePublicApi
  unbindProperty(name: string, suppressReset?: boolean): Ui5GridTablePublicApi
  bindAggregation(name: string, bindingInfo: Ui5BindingInput, template?: unknown): Ui5GridTablePublicApi
  unbindAggregation(name: string, suppressReset?: boolean): Ui5GridTablePublicApi
  allowTextSelection(allow: boolean): Ui5GridTablePublicApi
  addEventDelegate(delegate: Record<string, unknown>, listener?: unknown): Ui5GridTablePublicApi
  removeEventDelegate(delegate: Record<string, unknown>): Ui5GridTablePublicApi
  attachBrowserEvent(eventTypes: string, handler: (event: Event) => unknown, listener?: unknown): Ui5GridTablePublicApi
  detachBrowserEvent(eventTypes: string, handler: (event: Event) => unknown, listener?: unknown): Ui5GridTablePublicApi
  findAggregatedObjects(recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean): unknown[]
  findElements(recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean): unknown[]
  getIdForLabel(): string
  getOriginInfo(propertyName?: string): null
  isBusy(): boolean
  isFocusable(): boolean
  data(): Record<string, unknown>
  data(key: string): unknown | null
  data(values: Record<string, unknown> | null): Ui5GridTablePublicApi
  data(key: string, value: unknown, writeToDom?: boolean): Ui5GridTablePublicApi
  getCustomData(): unknown[]
  addCustomData(value: unknown): Ui5GridTablePublicApi
  insertCustomData(value: unknown, index: number): Ui5GridTablePublicApi
  removeCustomData(value: unknown | number | string): unknown | null
  removeAllCustomData(): unknown[]
  indexOfCustomData(value: unknown): number
  destroyCustomData(): Ui5GridTablePublicApi
  getLayoutData(): unknown | null
  setLayoutData(value: unknown | null): Ui5GridTablePublicApi
  destroyLayoutData(): Ui5GridTablePublicApi
  getFieldHelpDisplay(): unknown | null
  setFieldHelpDisplay(value: unknown | null): Ui5GridTablePublicApi
  indexOfDragDropConfig(value: Ui5TableDragDropConfig): number
  getWidth(): string
  getId(): string | undefined
  clone(idSuffix?: string, localIds?: string[], options?: { cloneChildren?: boolean, cloneBindings?: boolean }): VNode
  destroy(suppressInvalidate?: boolean): void
  getDomRef(): HTMLElement | null
  getFocusDomRef(): HTMLElement | null
  placeAt(reference: string | Element | { getDomRef(): Element | null }, position?: 'first' | 'last' | 'only' | number): this
  setWidth(value: string): this
  getRowHeight(): number
  setRowHeight(value: number | null): this
  getColumnHeaderHeight(): number
  setColumnHeaderHeight(value: number | null): this
  getColumnHeaderVisible(): boolean
  setColumnHeaderVisible(value: boolean): this
  getSelectionBehavior(): Ui5TableSelectionBehavior
  setSelectionBehavior(value: Ui5TableSelectionBehavior): this
  getEditable(): boolean
  setEditable(value: boolean): this
  getNavigationMode(): Ui5TableNavigationMode
  getThreshold(): number
  getScrollThreshold(): number
  getShowScrollHandle(): 'Default' | 'On' | 'Off'
  setShowScrollHandle(value: 'Default' | 'On' | 'Off'): this
  getEnableColumnReordering(): boolean
  setEnableColumnReordering(value: boolean): this
  getEnableGrouping(): boolean
  getShowColumnVisibilityMenu(): boolean
  setShowColumnVisibilityMenu(value: boolean): this
  getShowNoData(): boolean
  setShowNoData(value: boolean): this
  getVisibleRowCountMode(): Ui5TableVisibleRowCountMode
  getMinAutoRowCount(): number
  getFixedColumnCount(): number
  getFixedRowCount(): number
  getFixedBottomRowCount(): number
  getEnableColumnFreeze(): boolean
  setEnableColumnFreeze(value: boolean): this
  getEnableCellFilter(): boolean
  setEnableCellFilter(value: boolean): this
  getShowOverlay(): boolean
  getEnableSelectAll(): boolean
  setEnableSelectAll(value: boolean): this
  getEnableCustomFilter(): boolean
  setEnableCustomFilter(value: boolean): this
  getEnableBusyIndicator(): boolean
  getRowActionCount(): number
  getAlternateRowColors(): boolean
  setAlternateRowColors(value: boolean): this
  getBusy(): boolean
  getInterface(): Ui5GridTablePublicApi
  getTooltip(): Ui5ElementTooltip
  getTooltip_AsString(): string | undefined
  getTooltip_Text(): string | null | undefined
  getContextMenu(): Ui5TableContextMenu | null | undefined
  addSelectionInterval(from: number, to: number): this
  addAggregation(name: string, value: unknown, suppressInvalidate?: boolean): this
  applyFocusInfo(info?: Ui5TableFocusInfo & { id?: string, customId?: string }): this
  autoResizeColumn(visibleColumnIndex: number): void
  addRow(row: Record<string, unknown>): this
  bindRows(binding: Ui5TableBindingLike | Ui5BindingInput): this
  clearSelection(): this
  customFilter(column: string | number | Ui5TableColumnDefinition, value: string): void
  destroyAggregation(name: string, suppressInvalidate?: boolean): this
  destroyColumns(): this
  destroyRowMode(): this
  destroyRows(): this
  exportData(settings?: { delimiter?: string, includeHidden?: boolean }): { data: string, mimeType: string, columns: Ui5TableColumnDefinition[], rows: Array<Record<string, unknown>> }
  filter(column: string | number | Ui5TableColumnDefinition, value?: string): void
  focus(options?: Ui5TableFocusInfo): void
  freezeColumn(column: string | number | Ui5TableColumnDefinition): void
  getAggregation(name: string): unknown
  getAssociation(name: string, defaultForCreation?: string | string[] | null): unknown
  addAssociation(name: string, value: string | { getId(): string }, suppressInvalidate?: boolean): this
  removeAssociation(name: string, value: string | number | { getId(): string }, suppressInvalidate?: boolean): string | null
  removeAllAssociation(name: string, suppressInvalidate?: boolean): string[]
  getBinding(name?: 'rows' | null): Ui5TableBindingLike | undefined
  getBinding(name: 'rows' | 'columns'): Ui5TableBindingLike | undefined
  getBinding(name: Ui5GridTablePropertyName): Ui5BindingHandle | undefined
  getBinding(name: string): Ui5TableBindingLike | Ui5BindingHandle | undefined
  getCellControl(rowIndex: number, columnIndex: number, visibleColumnIndex?: boolean): HTMLElement | null
  getColumn(index: number): Ui5TableColumnDefinition | undefined
  getColumns(): Ui5TableColumnDefinition[]
  getContextByIndex(index: number): unknown
  getCreationRow(): import('vue').VNodeChild | null
  getDependents(): unknown[]
  getDragDropConfig(): Ui5TableDragDropConfig[]
  getFirstVisibleRow(): number
  getFocusInfo(): { id?: string, customId?: string } | null
  getFooter(): VNodeChild
  getToolbar(): VNodeChild
  getExtension(): VNodeChild
  getGroupBy(): string | Ui5TableColumnDefinition | null
  getNoData(): VNodeChild
  getPlugin(pluginType: string): Ui5TablePluginAdapter | undefined
  getPlugins(): Ui5TablePluginAdapter[]
  getGroupHeaderRowContextMenu(): Ui5TableContextMenu | null | undefined
  getProperty(name: string): unknown
  prop(propertyName: string): unknown
  prop(propertyName: string, value: unknown): this
  getRowCount(): number
  getRowActionTemplate(): ((context: Record<string, unknown>) => import('vue').VNodeChild) | null
  getDataRow(index: number): Record<string, unknown> | undefined
  getDataRows(): Array<Record<string, unknown>>
  getRow(index: number): Ui5GridTableRowRef | undefined
  getRowMode(): Ui5TableRowMode | Ui5TableRowModeType | null
  getRowSettingsTemplate(): ((context: Record<string, unknown>) => unknown) | null
  getRows(): Ui5GridTableRowRef[]
  getSelectedIndex(): number
  getSelectedIndices(): number[]
  getSelectionMode(): Ui5TableSelectionMode
  getSortedColumns(): Ui5TableColumnDefinition[]
  getTitle(): VNodeChild
  addPlugin(plugin: Ui5TablePluginAdapter): this
  insertPlugin(plugin: Ui5TablePluginAdapter, index: number): this
  removePlugin(plugin: Ui5TablePluginAdapter | number): Ui5TablePluginAdapter | undefined
  removeAllPlugin(): Ui5TablePluginAdapter[]
  destroyPlugin(): this
  addDependent(value: unknown): this
  setDependents(values: unknown[]): this
  insertDependent(value: unknown, index: number): this
  removeDependent(value: unknown): unknown | null
  removeAllDependents(): unknown[]
  indexOfDependent(value: unknown): number
  destroyDependents(): this
  addDragDropConfig(config: Ui5TableDragDropConfig): this
  insertDragDropConfig(config: Ui5TableDragDropConfig, index: number): this
  removeDragDropConfig(config: Ui5TableDragDropConfig | number): Ui5TableDragDropConfig | undefined
  removeAllDragDropConfig(): Ui5TableDragDropConfig[]
  destroyDragDropConfig(): this
  addAriaLabelledBy(id: string): this
  removeAriaLabelledBy(id: string | number): string | undefined
  removeAllAriaLabelledBy(): string[]
  destroyTitle(): this
  destroyFooter(): this
  destroyToolbar(): this
  destroyExtension(): this
  destroyNoData(): this
  destroyContextMenu(): this
  destroyGroupHeaderRowContextMenu(): this
  destroyCreationRow(): this
  destroyRowActionTemplate(): this
  destroyRowSettingsTemplate(): this
  getVisibleRowCount(): number
  indexOfColumn(column: string | number | Ui5TableColumnDefinition): number
  indexOfDataRow(row: Record<string, unknown>): number
  indexOfRow(row: Ui5GridTableRowRef): number
  insertAggregation(name: string, value: unknown, index: number, suppressInvalidate?: boolean): this
  insertColumn(column: Ui5TableColumnDefinition, index: number): this
  insertRow(row: Record<string, unknown>, index: number): this
  isIndexSelected(index: number): boolean
  moveColumn(column: string | number | Ui5TableColumnDefinition, newPos: number): void
  removeAggregation(name: string, value: unknown, suppressInvalidate?: boolean): unknown
  removeAllAggregation(name: string, suppressInvalidate?: boolean): unknown[]
  removeAllColumns(): Ui5TableColumnDefinition[]
  removeAllRows(): Array<Record<string, unknown>>
  removeColumn(column: string | number | Ui5TableColumnDefinition): Ui5TableColumnDefinition | undefined
  removeRow(row: number | Record<string, unknown>): null
  removeSelectionInterval(from: number, to: number): this
  selectAll(): this
  setAggregation(name: string, value: unknown, suppressInvalidate?: boolean): this
  setAssociation(name: string, value: string | Ui5TableColumnDefinition | string[] | null, suppressInvalidate?: boolean): this
  setBusy(value: boolean): this
  setColumnVisible(column: string | number | Ui5TableColumnDefinition, visible: boolean): void
  setColumnWidth(column: string | number | Ui5TableColumnDefinition, width: string): void
  setCreationRow(value: import('vue').VNodeChild | null): this
  setEnableBusyIndicator(value: boolean): this
  setEnableGrouping(value: boolean): this
  setFirstVisibleRow(index: number): this
  setFixedBottomRowCount(count: number): this
  setFixedColumnCount(count: number): this
  setFixedRowCount(count: number): this
  setFooter(value: VNodeChild | null): this
  setToolbar(value: VNodeChild | null): this
  setExtension(value: VNodeChild | null): this
  setGroupBy(value?: string | Ui5TableColumnDefinition): this
  setMinAutoRowCount(count: number): this
  setNavigationMode(mode: Ui5TableNavigationMode): this
  setNoData(value: VNodeChild | null): this
  setProperty(name: string, value: unknown, suppressInvalidate?: boolean): this
  setRowActionCount(count: number): this
  setRowActionTemplate(value: ((context: Record<string, unknown>) => import('vue').VNodeChild) | null): this
  setRowMode(value: Ui5TableRowMode | Ui5TableRowModeType | null): this
  setRowSettingsTemplate(value: ((context: Record<string, unknown>) => unknown) | null): this
  setScrollThreshold(threshold: number): this
  setSelectedIndex(index: number): this
  setSelectionInterval(from: number, to: number): this
  setSelectionMode(mode: Ui5TableSelectionMode | 'Multi'): this
  setShowOverlay(shown: boolean): this
  setThreshold(threshold: number): this
  setTitle(value: VNodeChild | null): this
  setGroupHeaderRowContextMenu(value: Ui5TableContextMenu | null): this
  setTooltip(value: Ui5ElementTooltip): this
  destroyTooltip(): this
  setVisibleRowCount(count: number): this
  setVisibleRowCountMode(mode: Ui5TableVisibleRowCountMode): this
  sort(column?: string | number | Ui5TableColumnDefinition, order?: Ui5TableSortOrder, add?: boolean): void
  unbindRows(): this
}

type Ui5GridTablePropertyName
  = | 'visible' | 'blocked' | 'fieldGroupIds' | 'width' | 'rowHeight' | 'columnHeaderHeight' | 'columnHeaderVisible'
    | 'visibleRowCount' | 'firstVisibleRow' | 'selectionMode' | 'selectionBehavior' | 'selectedIndex' | 'editable'
    | 'navigationMode' | 'threshold' | 'scrollThreshold' | 'showScrollHandle' | 'enableColumnReordering' | 'enableGrouping'
    | 'showColumnVisibilityMenu' | 'showNoData' | 'visibleRowCountMode' | 'minAutoRowCount' | 'fixedColumnCount'
    | 'fixedRowCount' | 'fixedBottomRowCount' | 'enableColumnFreeze' | 'enableCellFilter' | 'showOverlay'
    | 'enableSelectAll' | 'enableCustomFilter' | 'enableBusyIndicator' | 'busyIndicatorDelay' | 'busyIndicatorSize'
    | 'rowActionCount' | 'alternateRowColors'

type Ui5GridTableGeneratedPropertyApi = {
  [Name in Ui5GridTablePropertyName as `get${Capitalize<Name>}` extends keyof Ui5GridTablePublicApiMethods
    ? never
    : `get${Capitalize<Name>}`]: () => Exclude<Ui5GridTableProps[Name], undefined>
} & {
  [Name in Ui5GridTablePropertyName as `set${Capitalize<Name>}` extends keyof Ui5GridTablePublicApiMethods
    ? never
    : `set${Capitalize<Name>}`]: (value: Ui5GridTableProps[Name] | null) => Ui5GridTablePublicApi
}

type Ui5GridTableNativeEventName = Exclude<keyof Ui5GridTableEventMap, `update:${string}` | 'selectionChange' | 'pasteText'>
  | 'validationSuccess' | 'validationError' | 'parseError' | 'formatError' | 'modelContextChange'
type Ui5GridTableGeneratedEventApi = {
  [Name in Ui5GridTableNativeEventName as `attach${Capitalize<Name>}`]: {
    (handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5GridTablePublicApi
    (data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5GridTablePublicApi
  }
} & {
  [Name in Ui5GridTableNativeEventName as `detach${Capitalize<Name>}`]: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5GridTablePublicApi
} & {
  [Name in Ui5GridTableNativeEventName as `fire${Capitalize<Name>}`]: (parameters?: Record<string, unknown>) => Ui5GridTablePublicApi
}

export type Ui5GridTablePublicApi = Ui5GridTablePublicApiMethods & Ui5GridTableGeneratedPropertyApi & Ui5GridTableGeneratedEventApi & {
  isDestroyed(): boolean
  addStyleClass(styleClass: string): Ui5GridTablePublicApi
  removeStyleClass(styleClass: string): Ui5GridTablePublicApi
  toggleStyleClass(styleClass: string, add?: boolean): Ui5GridTablePublicApi
  hasStyleClass(styleClass: string): boolean
  attachEvent(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5GridTablePublicApi
  attachEvent(eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5GridTablePublicApi
  attachEventOnce(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5GridTablePublicApi
  attachEventOnce(eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5GridTablePublicApi
  detachEvent(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5GridTablePublicApi
  fireEvent(eventId: string, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean): Ui5GridTablePublicApi | boolean
  fireEvent(eventId: string, allowPreventDefault?: boolean, enableEventBubbling?: boolean): Ui5GridTablePublicApi | boolean
  getBindingInfo(name: string): Ui5BindingInfo | undefined
  isBound(name: string): boolean
  getBindingPath(name: string): string | undefined
  bindObject(bindingInfo: Ui5BindingInput): Ui5GridTablePublicApi
  unbindObject(modelName?: string): Ui5GridTablePublicApi
  bindContext(bindingInfo: Ui5BindingInput): Ui5GridTablePublicApi
  unbindContext(modelName?: string): Ui5GridTablePublicApi
  bindElement(bindingInfo: Ui5BindingInput): Ui5GridTablePublicApi
  unbindElement(modelName?: string): Ui5GridTablePublicApi
  getObjectBinding(modelName?: string): Ui5BindingHandle | undefined
  getElementBinding(modelName?: string): Ui5BindingHandle | undefined
  getBindingContext(modelName?: string): Ui5ModelBindingContext | undefined
  getBindingContextPath(modelName?: string): string | undefined
  getModel(modelName?: string): Ui5ModelInstance | undefined
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string): Ui5GridTablePublicApi
  hasModel(modelName?: string): boolean
  getOwnModels(): ReadonlyMap<string, Ui5ModelInstance>
  setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string): Ui5GridTablePublicApi
}
