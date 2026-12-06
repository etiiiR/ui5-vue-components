<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { ODataMessage } from '@ui5-vue/odata/messages'
import type { ODataFilterDescriptor, ODataFilterInput, ODataPropertyBinding, ODataSorter } from '@ui5-vue/odata/model'
import type { ComputedRef, VNode, VNodeChild } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5GridTablePublicApi } from './ui5GridTable'

import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5BeforeOpenContextMenuEvent, Ui5TableBindingLike, Ui5TableCellClickEvent, Ui5TableCellContext, Ui5TableCellContextMenuEvent, Ui5TableColumnCustomData, Ui5TableColumnDefinition, Ui5TableColumnMoveEvent, Ui5TableContextMenu, Ui5TableDragDropConfig, Ui5TableDragStartEvent, Ui5TableDropEvent, Ui5TableFocusInfo, Ui5TableNavigationMode, Ui5TableODataAggregationView, Ui5TablePasteEvent, Ui5TablePluginAdapter, Ui5TablePluginHost, Ui5TablePluginRow, Ui5TableRelativeDropPosition, Ui5TableRowCountConstraints, Ui5TableRowMode, Ui5TableRowModeType, Ui5TableRowSlotContext, Ui5TableSelectionBehavior, Ui5TableSelectionMode, Ui5TableSortOrder, Ui5TableVisibleRowCountMode } from './ui5Table'
import type { Ui5TableClipboardPlugins } from './ui5TableClipboard'
import type { Ui5TableTreeRowState, Ui5TreeTableKey, Ui5TreeTableSource, Ui5TreeTableToggleEvent } from './ui5TreeTable'
import { JsonListBinding } from '@ui5-vue/core/models/jsonModel'
import { isUi5StringFilterType } from '@ui5-vue/core/models/ui5FilterType'
import { useUi5LocaleDirection, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { ODataContext, ODataModel, serializeODataFilterInput } from '@ui5-vue/odata/model'
import { computed, getCurrentInstance, h, isVNode, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, reactive, ref, shallowReactive, shallowRef, toRaw, triggerRef, watch } from 'vue'
import { loadLegacyUi5ODataListAdapter } from './internal/loadLegacyUi5ODataListAdapter'
import { getNativeUi5ODataVersion, initializeNativeUi5V2ListBinding } from './internal/nativeUi5ODataBinding'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5TreeTablePaging from './internal/Ui5TreeTablePaging.vue'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5DataStateIndicator } from './ui5DataStateIndicator'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { handleUi5FocusFail } from './ui5FocusFail'
import GridCellContent from './ui5GridTableCellContent'
import { useUi5GridTableMessages } from './ui5GridTableMessages'
import { ui5GridTableMetadata } from './ui5GridTableMetadata'
import SlotContent from './ui5GridTableSlotContent'
import { sapIconRegistry } from './ui5IconRegistry'
import { getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import {
  fireUi5TableColumnMenuOpen,
  setUi5TableColumnProperty,
  ui5TableColumnApiKey,
  ui5TableColumnRegistrationKey,
  ui5TableLabelText,
} from './ui5Table'
import { measureHorizontalScrollbarHeight } from './ui5TableLayout'
import Ui5TreeItemExpander from './Ui5TreeItemExpander.vue'
import { createUi5ClipboardRowIdentity, useUi5TableClipboard } from './useUi5TableClipboard'
import { useUi5TreeTable } from './useUi5TreeTable'

type DataRow = Record<string, unknown>
type RegisteredColumn = ComputedRef<Ui5TableColumnDefinition>
type ColumnRef = number | string | Ui5TableColumnDefinition
interface DisplayRow {
  row: DataRow
  sourceIndex: number
  index: number
  slotIndex: number
  empty?: boolean
  groupHeader?: boolean
  summary?: boolean
  rowLevel?: number
  tree?: Ui5TableTreeRowState
  groupKey?: string
  groupName?: string
  groupCount?: number
  groupExpanded?: boolean
  aggregationTotal?: boolean
}
interface StandardRowCounts { count: number, scrollable: number, fixedTop: number, fixedBottom: number }
interface SortCriterion { property: string, order: Exclude<Ui5TableSortOrder, 'None'>, column: Ui5TableColumnDefinition }
interface FilterCriterion { property: string, value: unknown, value2?: unknown, operator: string, column: Ui5TableColumnDefinition }
interface KeyboardRangeSelection { anchorIndex: number, anchorSelected: boolean, selectedIndices: Set<number> }
type Ui5TableRowActionTemplate = (context: Ui5TableRowSlotContext) => VNodeChild
type Ui5TableRowSettingsTemplate = (context: Ui5TableRowSlotContext) => {
  class?: Record<string, boolean> | string | string[]
  highlight?: string
  highlightText?: string
  navigated?: boolean
} | undefined

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  visible?: boolean
  blocked?: boolean
  fieldGroupIds?: string[]
  rows?: DataRow[]
  binding?: Ui5TableBindingLike<DataRow>
  bindingContexts?: Ui5ModelBindingContext[]
  columnDefinitions?: Ui5TableColumnDefinition[]
  model?: object
  rowsPath?: string
  rowKey?: string
  clipboardPlugins?: Ui5TableClipboardPlugins
  treeRowState?: (sourceIndex: number) => Ui5TableTreeRowState | undefined
  summaryRow?: (row: DataRow) => boolean
  width?: string
  height?: string
  rowHeight?: number | null
  columnHeaderHeight?: number | null
  columnHeaderVisible?: boolean
  /** Keep a Select All row when the data column headers are hidden. */
  selectionHeaderOnly?: boolean
  /** Disable the Select All control while the binding's final row count is unknown. */
  selectAllRequiresFinalCount?: boolean
  visibleRowCount?: number
  firstVisibleRow?: number
  /**
   * Vue extension: `Page` turns off scrolling (no vertical scrollbar, wheel or keyboard scrolling, no prefetch); the
   * owner moves `firstVisibleRow` page by page, as Ui5DataTable's paginator does. Default `Scroll` (sap.ui.table).
   */
  rowNavigation?: 'Scroll' | 'Page'
  /** Share the horizontal scroll position with another grid. */
  horizontalScrollOffset?: number
  /** @internal Reuse overlapping fetch windows when DataTable scrolls its server binding. */
  serverScrollChunkSize?: number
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
  extension?: VNodeChild | VNodeChild[]
  noData?: VNodeChild | null
  rowMode?: Ui5TableRowMode | Ui5TableRowModeType | null
  creationRow?: VNodeChild | null
  rowActionTemplate?: Ui5TableRowActionTemplate | null
  rowSettingsTemplate?: Ui5TableRowSettingsTemplate | null
  groupBy?: string | Ui5TableColumnDefinition | null
  tooltip?: Ui5ElementTooltip
  contextMenu?: Ui5TableContextMenu | null
  groupHeaderRowContextMenu?: Ui5TableContextMenu | null
  dragDropConfig?: Ui5TableDragDropConfig[]
  plugins?: Ui5TablePluginAdapter[]
  ariaLabelledBy?: string[]
}>(), {
  id: undefined,
  visible: true,
  blocked: false,
  fieldGroupIds: () => [],
  rows: undefined,
  binding: undefined,
  bindingContexts: undefined,
  columnDefinitions: () => [],
  model: undefined,
  rowsPath: '/ProductCollection',
  rowKey: 'ProductId',
  width: 'auto',
  height: undefined,
  rowHeight: null,
  columnHeaderHeight: null,
  columnHeaderVisible: true,
  visibleRowCount: 10,
  firstVisibleRow: 0,
  rowNavigation: 'Scroll',
  selectionMode: 'MultiToggle',
  selectionBehavior: 'RowSelector',
  selectedIndex: -1,
  editable: true,
  navigationMode: 'Scrollbar',
  threshold: 100,
  scrollThreshold: -1,
  showScrollHandle: 'Default',
  enableColumnReordering: true,
  enableGrouping: false,
  showColumnVisibilityMenu: false,
  showNoData: true,
  visibleRowCountMode: 'Fixed',
  minAutoRowCount: 5,
  fixedColumnCount: 0,
  fixedRowCount: 0,
  fixedBottomRowCount: 0,
  enableColumnFreeze: false,
  enableCellFilter: false,
  showOverlay: false,
  enableSelectAll: true,
  enableCustomFilter: false,
  enableBusyIndicator: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  rowActionCount: 0,
  alternateRowColors: false,
  title: null,
  footer: null,
  toolbar: null,
  extension: null,
  noData: null,
  rowMode: null,
  creationRow: null,
  rowActionTemplate: null,
  rowSettingsTemplate: null,
  groupBy: null,
  tooltip: undefined,
  contextMenu: undefined,
  groupHeaderRowContextMenu: undefined,
  dragDropConfig: () => [],
  plugins: () => [],
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{
  'update:width': [value: string]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:fieldGroupIds': [value: string[]]
  'validateFieldGroup': [fieldGroupIds: string[]]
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
  'update:extension': [extension: VNodeChild | VNodeChild[]]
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
  'update:binding': [binding: Ui5TableBindingLike<DataRow> | undefined]
  'update:groupBy': [column: string | Ui5TableColumnDefinition | null]
  'update:contextMenu': [contextMenu: Ui5TableContextMenu | null]
  'update:groupHeaderRowContextMenu': [contextMenu: Ui5TableContextMenu | null]
  'update:plugins': [plugins: Ui5TablePluginAdapter[]]
  'update:dragDropConfig': [configs: Ui5TableDragDropConfig[]]
  'update:ariaLabelledBy': [ids: string[]]
  'update:creationRow': [value: VNodeChild | null]
  'update:rowActionTemplate': [value: Ui5TableRowActionTemplate | null]
  'update:rowSettingsTemplate': [value: Ui5TableRowSettingsTemplate | null]
  'selectionChange': [rows: DataRow[], indices: number[]]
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
  'customFilter': [event: { column: Ui5TableColumnDefinition, value?: string | null }]
  'firstVisibleRowChanged': [event: { firstVisibleRow: number }]
  'update:horizontalScrollOffset': [offset: number]
  'busyStateChanged': [event: { busy: boolean }]
  'paste': [event: Ui5TablePasteEvent]
  'pasteText': [text: string]
  'hierarchyToggle': [event: Ui5TreeTableToggleEvent]
  'hierarchyLoadError': [event: { key?: Ui5TreeTableKey, error: unknown }]
  'rowsUpdated': [event: Record<string, never>]
}>()
const slots = defineSlots<{
  default?: () => VNode[]
  /** Vue extension: an extra header row under the column headers, one cell per visible column (Ui5DataTable filters). */
  headerRow?: (props: { column: Ui5TableColumnDefinition, columnIndex: number }) => unknown
  title?: () => VNode[]
  toolbar?: () => VNode[]
  extension?: () => VNode[]
  footer?: () => VNode[]
  noData?: () => VNode[]
  creationRow?: () => VNode[]
  columnHeader?: (props: { column: Ui5TableColumnDefinition, label: string }) => VNode[]
  cell?: (props: Ui5TableCellContext & { column: Ui5TableColumnDefinition }) => VNode[]
  rowAction?: (props: { row: unknown, index: number, bindingContext: unknown }) => VNode[]
}>()
const hierarchySource = shallowRef<Ui5TreeTableSource>()
const aggregationView = shallowRef<{ owner: object, view: Ui5TableODataAggregationView }>()
const aggregationTotals = computed(() => aggregationView.value?.view.totals ?? [])
const hierarchy = useUi5TreeTable({
  nodes: () => [],
  source: () => hierarchySource.value,
  initialLevels: () => 0,
  collapseRecursive: () => true,
  onToggle: event => emit('hierarchyToggle', event),
  onError: (error, key) => emit('hierarchyLoadError', { key, error }),
})
const treeRowState = computed(() => props.treeRowState ?? (hierarchySource.value ? hierarchy.rowState : undefined))
const localeIsRtl = useUi5LocaleDirection()
const treeLabelLanguage = useUi5LocaleLanguage()
const modelContext = useUi5ModelContext()
const gridTableMessages = useUi5GridTableMessages()
const componentInstance = getCurrentInstance()
interface TableEventRegistration {
  handler: (event: Record<string, unknown>, data?: unknown) => void
  data: unknown
  listener: unknown
  once: boolean
}
interface GridTablePropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  binding?: Ui5BindingHandle
  onChange: () => void
  isUpdating?: boolean
  stopModelWatch?: () => void
  stopContextWatch?: () => void
}
interface GridTableAggregationBinding {
  info: Ui5BindingInfo
  modelName: string
  binding?: Ui5TableBindingLike<DataRow>
  created: unknown[]
  onChange: () => void
  stopNativeV2Refresh?: () => void
  stopModelWatch?: () => void
}
const tableEventHandlers = new Map<string, TableEventRegistration[]>()
const tableEventNames = Object.keys(ui5GridTableMetadata.getEvents())

function createTableEvent(eventId: string, source: object = {}, parameters: Record<string, unknown>) {
  const eventSource = source as Record<string, unknown>
  let defaultPrevented = false
  let bubbleCanceled = false
  const originalPreventDefault = eventSource.preventDefault
  parameters.id ||= api.getId()
  return {
    ...eventSource,
    id: parameters.id,
    type: eventId,
    target: api,
    parameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: (name: string) => parameters[name as keyof typeof parameters],
    getParameters: () => parameters,
    cancelBubble: () => { bubbleCanceled = true },
    isBubbleCanceled: () => bubbleCanceled,
    preventDefault: () => {
      defaultPrevented = true
      if (typeof originalPreventDefault === 'function')
        (originalPreventDefault as () => void).call(source)
    },
    isDefaultPrevented: () => defaultPrevented,
  }
}

function emitTableEvent(eventId: string, source: object = {}, preserveParameters = false) {
  const eventSource = source as Record<string, unknown>
  const parameters = preserveParameters
    ? eventSource
    : Object.fromEntries(Object.entries(eventSource).filter(([key, value]) => key !== 'defaultPrevented' && key !== 'preventDefault' && typeof value !== 'function'))
  const event = createTableEvent(eventId, source, parameters)
  const registrations = tableEventHandlers.get(eventId) ?? []
  for (const registration of [...registrations]) {
    if (registration.once)
      detachTableEvent(eventId, registration.handler, registration.listener)
    registration.handler.call(registration.listener ?? api, event, registration.data)
  }
  if (tableEventNames.includes(eventId))
    (emit as (event: string, payload: unknown) => void)(eventId, source)
  return event
}

function isTableEventBubbleCanceled(event: unknown) {
  if (!event || typeof event !== 'object')
    return false
  const bubbleState = event as { isBubbleCanceled?: () => boolean, bCancelBubble?: boolean }
  return bubbleState.isBubbleCanceled?.() ?? bubbleState.bCancelBubble === true
}

function bubbleEventToManagedParent(eventId: string, event: Record<string, unknown>, allowPreventDefault = false) {
  const parent = getParent() as {
    bubbleEvent?: (name: string, event: unknown) => unknown
    fireEvent?: (name: string, parameters: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => unknown
  } | null
  if (typeof parent?.bubbleEvent === 'function') {
    parent.bubbleEvent(eventId, event)
  }
  else if (typeof parent?.fireEvent === 'function') {
    const parameters = typeof event.getParameters === 'function'
      ? (event.getParameters as () => Record<string, unknown>)()
      : event.parameters as Record<string, unknown> ?? {}
    const result = parent.fireEvent(eventId, parameters, allowPreventDefault, true)
    if (allowPreventDefault && result === false && typeof event.preventDefault === 'function')
      (event.preventDefault as () => void)()
  }
}

function bubbleTableEvent(eventId: string, event: unknown) {
  for (const registration of [...(tableEventHandlers.get(eventId) ?? [])]) {
    if (registration.once)
      detachTableEvent(eventId, registration.handler, registration.listener)
    registration.handler.call(registration.listener ?? api, event as Record<string, unknown>, registration.data)
  }
  if (tableEventNames.includes(eventId)) {
    (emit as (event: string, payload: unknown) => void)(eventId, event)
  }
  if (!isTableEventBubbleCanceled(event))
    bubbleEventToManagedParent(eventId, event as Record<string, unknown>)
}

function attachTableEvent(eventId: string, args: unknown[], once = false) {
  const [dataOrHandler, handlerOrListener, explicitListener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as TableEventRegistration['handler']
  if (typeof handler !== 'function')
    return api
  const registrations = tableEventHandlers.get(eventId) ?? []
  registrations.push({
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: (hasData ? explicitListener : handlerOrListener) ?? api,
    once,
  })
  tableEventHandlers.set(eventId, registrations)
  return api
}

function detachTableEvent(eventId: string, handler: TableEventRegistration['handler'], listener: unknown = api) {
  const registrations = tableEventHandlers.get(eventId)
  const index = registrations?.findIndex(registration => registration.handler === handler && registration.listener === listener) ?? -1
  if (index >= 0) {
    registrations!.splice(index, 1)
    if (!registrations!.length)
      tableEventHandlers.delete(eventId)
  }
  return api
}

function fireTableEvent(eventId: string, parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) {
  const event = emitTableEvent(eventId, parameters, true)
  if (enableEventBubbling && !event.isBubbleCanceled())
    bubbleEventToManagedParent(eventId, event, allowPreventDefault)
  return allowPreventDefault ? !event.isDefaultPrevented() : api
}
function fireColumnSelect(column: Ui5TableColumnDefinition) {
  const event = {
    column,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('columnSelect', event)
  return !event.defaultPrevented
}
function messageStripIcon(type: string) {
  if (type === 'Error')
    return 'error'
  if (type === 'Warning')
    return 'alert'
  if (type === 'Success')
    return 'sys-enter-2'
  return 'information'
}
function messageStripTypeText(type: string) {
  const key = `MESSAGE_STRIP_${type.toUpperCase()}` as keyof typeof gridTableMessages.value
  return gridTableMessages.value[key]
}
function messageStripCloseText(type: string) {
  const key = `MESSAGE_STRIP_${type.toUpperCase()}_CLOSE_BUTTON` as keyof typeof gridTableMessages.value
  return gridTableMessages.value[key]
}
const GRID_ROW_HEIGHT = 33
const TABLE_ROW_HORIZONTAL_FRAME_SIZE = 1
const GRID_ROW_HEIGHT_BY_DENSITY = { cozy: 49, compact: GRID_ROW_HEIGHT, condensed: 25 } as const
const GRID_SELECTOR_WIDTH_BY_DENSITY = { cozy: 48, compact: 32, condensed: 32 } as const
const MAX_VERTICAL_SCROLL_HEIGHT = 1_000_000
type GridTableDensity = keyof typeof GRID_ROW_HEIGHT_BY_DENSITY

function hasGridTableDensityClass(start?: Element | null) {
  let element = start ?? (typeof document === 'undefined' ? null : document.documentElement)
  while (element) {
    if (['sapUiSizeCozy', 'sapUiSizeCompact', 'sapUiSizeCondensed'].some(name => element!.classList.contains(name)))
      return true
    element = element.parentElement
  }
  return false
}
function detectGridTableDensity(start?: Element | null): GridTableDensity {
  let element = start ?? (typeof document === 'undefined' ? null : document.documentElement)
  let compact = false
  let condensed = false
  while (element) {
    compact ||= element.classList.contains('sapUiSizeCompact')
    condensed ||= element.classList.contains('sapUiSizeCondensed')
    element = element.parentElement
  }
  if (condensed)
    return 'condensed'
  if (compact)
    return 'compact'
  return 'cozy'
}

const tableDensity = ref<GridTableDensity>(detectGridTableDensity())
// True when no ancestor sets a density class: the table then sizes itself as cozy, but the theme's cozy rules do not apply.
const implicitDensity = ref(!hasGridTableDensityClass())
const measuredHeaderAreaHeight = ref(0)
const cellControlInstances = new Map<string, unknown>()
function computeStandardizedRowCounts(count: number, fixedTop: number, fixedBottom: number, constraints: Ui5TableRowCountConstraints = {}): StandardRowCounts {
  count = Math.max(0, Math.trunc(count))
  if (constraints.fixedTop === true)
    fixedTop = 1
  else if (constraints.fixedTop === false)
    fixedTop = 0
  if (constraints.fixedBottom === true)
    fixedBottom = 1
  else if (constraints.fixedBottom === false)
    fixedBottom = 0
  fixedTop = Math.max(0, Math.trunc(fixedTop))
  fixedBottom = Math.max(0, Math.trunc(fixedBottom))

  if (fixedTop + fixedBottom >= count) {
    const excess = Math.max(0, fixedTop + fixedBottom - (count - 1))
    fixedBottom = Math.max(fixedBottom > 0 ? 1 : 0, fixedBottom - excess)
    fixedTop = Math.max(fixedTop > 0 ? 1 : 0, fixedTop - Math.max(0, fixedTop + fixedBottom - (count - 1)))
  }
  if (fixedTop + fixedBottom >= count)
    fixedBottom = 0
  if (fixedTop + fixedBottom >= count)
    fixedTop = 0

  return { count, scrollable: count - fixedTop - fixedBottom, fixedTop, fixedBottom }
}

const localProps = shallowReactive({ ...props })
watch(() => ({ ...props }), (next, previous) => {
  for (const key of Object.keys(next) as Array<keyof typeof next>) {
    if (!Object.is(next[key], previous[key]))
      (localProps as unknown as Record<string, unknown>)[key] = next[key]
  }
})

const tablePropertyNames = [
  'visible',
  'blocked',
  'fieldGroupIds',
  'width',
  'rowHeight',
  'columnHeaderHeight',
  'columnHeaderVisible',
  'visibleRowCount',
  'firstVisibleRow',
  'selectionMode',
  'selectionBehavior',
  'selectedIndex',
  'editable',
  'navigationMode',
  'threshold',
  'scrollThreshold',
  'showScrollHandle',
  'enableColumnReordering',
  'enableGrouping',
  'showColumnVisibilityMenu',
  'showNoData',
  'visibleRowCountMode',
  'minAutoRowCount',
  'fixedColumnCount',
  'fixedRowCount',
  'fixedBottomRowCount',
  'enableColumnFreeze',
  'enableCellFilter',
  'showOverlay',
  'enableSelectAll',
  'enableCustomFilter',
  'enableBusyIndicator',
  'busyIndicatorDelay',
  'busyIndicatorSize',
  'rowActionCount',
  'alternateRowColors',
] as const
const tablePropertyEnumValues: Record<string, readonly string[]> = {
  'sap.ui.table.SelectionBehavior': ['Row', 'RowSelector', 'RowOnly'],
  'sap.ui.table.ShowScrollHandle': ['Default', 'On', 'Off'],
}
function normalizeSelectionMode(mode: Ui5TableSelectionMode | 'Multi'): Ui5TableSelectionMode {
  if (mode === 'Multi') {
    console.warn(`The selection mode 'Multi' is deprecated and must not be used anymore. Your setting was defaulted to selection mode 'MultiToggle'`)
    return 'MultiToggle'
  }
  return mode
}

const registeredColumns = shallowRef<RegisteredColumn[]>([])
const tableApiParent = shallowRef<unknown>(null)
provide(ui5TableColumnRegistrationKey, (column) => {
  registeredColumns.value = [...registeredColumns.value, column]
  return () => {
    registeredColumns.value = registeredColumns.value.filter(item => item !== column)
  }
})
provide(ui5TableColumnApiKey, {
  sort: (column, order, add) => sort(column, order, add),
  filter: (column, value) => filter(column, value),
  openColumnMenu: (column, menu, beforeOpen) => openColumnMenuForColumn(column, menu, beforeOpen),
  autoResize: column => autoResizeColumnDefinition(column),
  getIndex: column => indexOfColumn(column),
  getParent: () => tableApiParent.value,
  isGroupingEnabled: () => enableGroupingValue.value,
  bubbleEvent: bubbleTableEvent,
})
const registeredColumnsNow = computed(() => registeredColumns.value.map(column => column.value))
const programmaticColumns = shallowRef<Ui5TableColumnDefinition[]>([])
const boundColumnDefinitions = shallowRef<Ui5TableColumnDefinition[]>([])
const columnBindingValue = shallowRef<Ui5TableBindingLike<DataRow> | undefined>()
let columnBindingChangeHandler: (() => void) | undefined
const omittedColumnProperties = ref(new Set<string>())
const registeredColumnList = computed(() => [...registeredColumnsNow.value, ...localProps.columnDefinitions, ...programmaticColumns.value, ...boundColumnDefinitions.value].map(column => reactive(column)).filter(column => !omittedColumnProperties.value.has(column.property)))
const columnOrderTokens = new WeakMap<object, string>()
let nextColumnOrderToken = 0
function columnOrderToken(column: Ui5TableColumnDefinition) {
  let token = columnOrderTokens.get(column)
  if (!token) {
    token = `column-${++nextColumnOrderToken}`
    columnOrderTokens.set(column, token)
  }
  return token
}
const columnOrder = ref<string[]>([])
const orderedColumnList = computed(() => {
  if (!columnOrder.value.length)
    return registeredColumnList.value
  const order = new Map(columnOrder.value.map((token, index) => [token, index]))
  return [...registeredColumnList.value].sort((a, b) => (order.get(columnOrderToken(a)) ?? Number.MAX_SAFE_INTEGER) - (order.get(columnOrderToken(b)) ?? Number.MAX_SAFE_INTEGER))
})
const columns = computed(() => orderedColumnList.value.filter(column => column.visible !== false && column.template !== null && !column.grouped))
// O(1) column lookups: position within the ordered list, and proxy/raw -> registered column.
const orderedColumnIndexes = computed(() => {
  const indexes = new Map<object, number>()
  orderedColumnList.value.forEach((column, index) => {
    if (!indexes.has(column))
      indexes.set(column, index)
  })
  return indexes
})
const registeredColumnLookup = computed(() => {
  const lookup = new Map<object, Ui5TableColumnDefinition>()
  for (const item of registeredColumnList.value) {
    if (!lookup.has(item))
      lookup.set(item, item)
    const rawItem = toRaw(item)
    if (!lookup.has(rawItem))
      lookup.set(rawItem, item)
  }
  return lookup
})
const renderDummyColumn = computed(() => columns.value.length > 0 && columns.value.every((column) => {
  const width = column.width?.trim()
  return width != null && width !== '' && width !== 'auto' && !width.endsWith('%')
}))
const headerRowCount = computed(() => localProps.columnHeaderVisible
  ? Math.max(1, ...columns.value.map(column => column.multiLabels?.length ?? 0))
  : 0)
/** The `headerRow` slot row under the column headers (not a sap.ui.table header row: no labels, menus or spans). */
const extraHeaderRowCount = computed(() => localProps.columnHeaderVisible && slots.headerRow ? 1 : 0)
const pageNavigation = computed(() => props.rowNavigation === 'Page')
function headerSpanAt(column: Ui5TableColumnDefinition, rowIndex: number) {
  const configured = column.headerSpan ?? 1
  const value = Array.isArray(configured) ? configured[rowIndex] ?? 1 : String(configured).split(',')[rowIndex] ?? 1
  const parsed = Number.parseInt(String(value), 10)
  return Number.isFinite(parsed) ? Math.max(1, parsed) : 1
}
function maxHeaderSpan(column: Ui5TableColumnDefinition) {
  const configured = column.headerSpan ?? 1
  const spans = Array.isArray(configured) ? configured : String(configured).split(',')
  return Math.max(1, ...spans.map((value) => {
    const parsed = Number.parseInt(String(value), 10)
    return Number.isFinite(parsed) ? parsed : 1
  }))
}
const computedFixedColumnCount = computed(() => {
  const allColumns = orderedColumnList.value
  const requestedCount = Math.max(0, Math.min(allColumns.length, Math.trunc(fixedColumnCountValue.value)))
  if (requestedCount === 0)
    return 0
  const lastFixedColumn = allColumns[requestedCount - 1]
  return Math.min(allColumns.length, Math.max(requestedCount, requestedCount - 1 + maxHeaderSpan(lastFixedColumn)))
})
function headerText(column: Ui5TableColumnDefinition, rowIndex: number): VNodeChild {
  if (column.multiLabels?.length)
    return (column.multiLabels[rowIndex] ?? '') as VNodeChild
  return rowIndex === 0 ? (column.label ?? '') as VNodeChild : ''
}
function renderHeaderLabel(column: Ui5TableColumnDefinition, rowIndex: number): VNodeChild {
  const content = headerText(column, rowIndex)
  if (typeof content !== 'string' && typeof content !== 'number' && content != null && !(typeof content === 'object' && !isVNode(content)))
    return content

  const text = ui5TableLabelText(content)
  return h('span', {
    class: ['sapMLabel', 'sapMLabelMaxWidth', ...(text ? [] : ['sapMLabelNoText'])],
  }, [
    h('div', { class: 'sapMLabelInner' }, [
      h('span', { class: 'sapMLabelTextWrapper' }, [
        h('bdi', { class: 'sapUiSelectable' }, text),
      ]),
      h('span', { 'class': 'sapMLabelColonAndRequired', 'aria-hidden': 'true' }),
    ]),
  ])
}
function renderHeaderAction(action: unknown): VNodeChild {
  if (action == null || typeof action === 'boolean')
    return null
  if (Array.isArray(action))
    return action.map(renderHeaderAction)
  return typeof action === 'string' || typeof action === 'number' || isVNode(action) ? action as VNodeChild : null
}
function headerActionRow(column: Ui5TableColumnDefinition) {
  if (!column.multiLabels?.length)
    return 0
  for (let index = column.multiLabels.length - 1; index >= 0; index--) {
    if (column.multiLabels[index])
      return index
  }
  return 0
}
const headerRows = computed(() => {
  const visibleColumns = columns.value
  const orderedIndexes = orderedColumnIndexes.value
  return Array.from({ length: headerRowCount.value }, (_, rowIndex) => {
    const cells: Array<{ column: Ui5TableColumnDefinition, columnIndex: number, span: number }> = []
    let coveredUntil = -1
    visibleColumns.forEach((column, columnIndex) => {
      if (columnIndex <= coveredUntil)
        return
      const requestedSpan = headerSpanAt(column, rowIndex)
      let span = 1
      // Visible columns keep the ordered-list order, so a span of 1 always covers just this column.
      if (requestedSpan > 1) {
        const startIndex = orderedIndexes.get(column) ?? -1
        let covered = 0
        for (let candidateIndex = columnIndex; candidateIndex < visibleColumns.length; candidateIndex++) {
          if ((orderedIndexes.get(visibleColumns[candidateIndex]!) ?? -1) - startIndex < requestedSpan)
            covered++
        }
        span = Math.max(1, covered)
      }
      cells.push({ column, columnIndex, span })
      coveredUntil = columnIndex + span - 1
    })
    return { index: rowIndex, cells }
  })
})
const hasColumnCreationTemplate = computed(() => columns.value.some(column => typeof column.creationCell === 'function'))

// Split path segments are cached: sorting, filtering and cell rendering resolve the same few
// column paths for every row. `null` marks a path that resolves to the source itself.
// One collator for every client-side comparison (String#localeCompare with options builds one per call).
const gridSortCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const pathSegmentsCache = new Map<string, string[] | null>()
const MAX_CACHED_PATHS = 1000
function pathSegments(modelPath: string): string[] | null {
  const cached = pathSegmentsCache.get(modelPath)
  if (cached !== undefined)
    return cached
  const normalizedPath = modelPath.replace(/^\//, '')
  const segments = normalizedPath ? normalizedPath.split('/').filter(Boolean) : null
  if (pathSegmentsCache.size >= MAX_CACHED_PATHS)
    pathSegmentsCache.clear()
  pathSegmentsCache.set(modelPath, segments)
  return segments
}
function getPathValue(source: unknown, path: string): unknown {
  const separator = path.indexOf('>')
  const modelPath = separator >= 0 ? path.slice(separator + 1) : path
  const pathModel = source as { getProperty?: (path: string) => unknown } | null | undefined
  if (typeof pathModel?.getProperty === 'function')
    return pathModel.getProperty(modelPath.startsWith('/') ? modelPath : `/${modelPath}`)
  const segments = pathSegments(modelPath)
  if (!segments)
    return source
  let value: unknown = source
  for (const segment of segments)
    value = value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined
  return value
}

function getRowsModelInfo() {
  const modelSeparatorIndex = localProps.rowsPath.indexOf('>')
  const modelName = modelSeparatorIndex > 0 ? localProps.rowsPath.slice(0, modelSeparatorIndex) : undefined
  const modelPath = modelSeparatorIndex > 0 ? localProps.rowsPath.slice(modelSeparatorIndex + 1) : localProps.rowsPath
  const parentContextPath = modelContext.getBindingContext(modelName)?.getPath()
  const path = (modelPath.startsWith('/')
    ? modelPath
    : `${parentContextPath ? `${parentContextPath.replace(/\/$/, '')}/` : '/'}${modelPath}`).replace(/\/$/, '')
  return { model: modelContext.getModel(modelName), path }
}

const bindingValue = shallowRef<Ui5TableBindingLike<DataRow> | undefined>(localProps.binding)
const rowBindingRevision = ref(0)
const objectBindings = shallowReactive(new Map<string, { info: Ui5BindingInfo, parentContext?: Ui5ModelBindingContext, binding?: Ui5BindingHandle, context?: Ui5ModelBindingContext, onChange: () => void }>())
const propertyBindings = shallowReactive(new Map<string, GridTablePropertyBinding>())
const aggregationBindings = shallowReactive(new Map<string, GridTableAggregationBinding>())
const unboundAggregations = shallowReactive(new Set<string>())
const cellPropertyBindings = new Map<string, ODataPropertyBinding>()
const contextBindingIds = new WeakMap<ODataContext, number>()
let nextContextBindingId = 0
const pendingBindingQueryRequests = new Map<Ui5TableBindingLike<DataRow>, number>()
const externalBindingOwnsRows = computed(() => Boolean(
  !hierarchySource.value
  && bindingValue.value
  && !localProps.rows
  && !localProps.bindingContexts,
))
const externalBindingSupportsClientGrouping = computed(() => bindingValue.value instanceof JsonListBinding
  || bindingValue.value?.isA?.('sap.ui.model.ClientListBinding') === true)
const items = computed<DataRow[]>(() => {
  if (hierarchySource.value)
    return hierarchy.visible.value.map(({ node }) => node.row)
  void rowBindingRevision.value
  if (localProps.rows)
    return localProps.rows
  if (localProps.bindingContexts)
    return localProps.bindingContexts.map(context => context.getObject?.() as DataRow ?? {})
  if (bindingValue.value?.contexts?.value) {
    const contexts = bindingValue.value.contexts.value
    const reportedLength = bindingValue.value.getLength?.() ?? bindingValue.value.length?.value ?? contexts.length
    const length = Math.max(contexts.length, Number.isFinite(reportedLength) ? Math.max(0, Math.trunc(reportedLength)) : contexts.length)
    return Array.from({ length }, (_, index) => contexts[index]?.getObject?.() as DataRow ?? {})
  }
  if (bindingValue.value?.getAllCurrentContexts)
    return bindingValue.value.getAllCurrentContexts().map(context => context?.getObject?.() as DataRow ?? {})
  if (bindingValue.value?.getContexts) {
    const length = Math.max(0, bindingValue.value.getLength?.() ?? bindingValue.value.length?.value ?? 0)
    return bindingValue.value.getContexts(0, length, scrollThresholdValue.value !== -1 ? scrollThresholdValue.value : thresholdValue.value, true).map(context => context?.getObject?.() as DataRow ?? {})
  }
  if (aggregationBindings.has('rows') || unboundAggregations.has('rows'))
    return []
  const { model, path } = getRowsModelInfo()
  const result = model ? getPathValue(model, path) : undefined
  return Array.isArray(result) ? result as DataRow[] : []
})
const selectionDataCount = computed<number | undefined>(() => {
  if (hierarchySource.value)
    return items.value.length
  void rowBindingRevision.value
  const binding = bindingValue.value
  const length = binding?.getLength?.() ?? binding?.length?.value
  if (typeof length === 'number' && Number.isFinite(length)) {
    if (externalBindingOwnsRows.value && length < 0)
      return undefined
    if (length >= 0)
      return Math.trunc(length)
  }
  return items.value.length
})
let previousSelectionDataCount = selectionDataCount.value

const sortCriteria = ref<SortCriterion[]>([])
const filterCriteria = ref<FilterCriterion[]>([])
const clientGroupingSortSnapshots = new WeakMap<object, unknown>()
let activeClientGroupingSort: { binding: Ui5TableBindingLike<DataRow>, property: string } | undefined
const visibleRowCountOverride = ref<number | null>(null)
const interactiveRowCountOverride = ref<number | null>(null)
const interactiveViewportMaxRowCount = ref(0)
const autoVisibleRowCount = ref(Math.max(localProps.minAutoRowCount, localProps.visibleRowCount))
let autoRowModeMeasured = false
const selectionMode = ref<Ui5TableSelectionMode>(normalizeSelectionMode(localProps.selectionMode))
const titleValue = shallowRef<VNodeChild | null>(localProps.title)
const footerValue = shallowRef<VNodeChild | null>(localProps.footer)
const toolbarValue = shallowRef<VNodeChild | null>(localProps.toolbar)
const extensionValue = shallowRef<VNodeChild[]>(localProps.extension == null ? [] : Array.isArray(localProps.extension) ? [...localProps.extension] : [localProps.extension])
const noDataValue = shallowRef<VNodeChild | null>(localProps.noData)
const renderedNoData = computed<VNodeChild>(() => noDataValue.value ?? gridTableMessages.value.TBL_NO_DATA)
const tooltipValue = shallowRef(localProps.tooltip == null || typeof localProps.tooltip !== 'object' ? localProps.tooltip : toRaw(localProps.tooltip))
if (Object.hasOwn(componentInstance?.vnode.props ?? {}, 'tooltip'))
  warnUnsupportedTableTooltip()
const visibleValue = ref(localProps.visible)
const blockedValue = ref(localProps.blocked)
const blockedLayerElement = ref<HTMLElement | null>(null)
const fieldGroupIdsValue = ref([...localProps.fieldGroupIds])
const enableGroupingValue = ref(localProps.enableGrouping)
const groupByValue = ref(localProps.groupBy)
const collapsedGroupKeys = ref(new Set<string>())
const collapsedGroupSelections = new Map<string, { sourceIndices: number[], leadSourceIndex?: number }>()
const groupingColumn = computed(() => {
  if (!enableGroupingValue.value || (externalBindingOwnsRows.value && !externalBindingSupportsClientGrouping.value) || !groupByValue.value)
    return undefined
  const column = resolveColumn(groupByValue.value)
  return column?.grouped ? column : undefined
})
const groupingProperty = computed(() => groupingColumn.value ? propertyFor(groupingColumn.value, 'sort') : undefined)
const clientGroupingColumn = computed(() => externalBindingOwnsRows.value && !externalBindingSupportsClientGrouping.value ? undefined : groupingColumn.value)
const clientGroupingProperty = computed(() => clientGroupingColumn.value ? propertyFor(clientGroupingColumn.value, 'sort') : undefined)
function groupKeyFor(value: unknown) {
  return `${value === null ? 'null' : typeof value}:${String(value ?? '')}`
}
const showOverlayValue = ref(localProps.showOverlay)
const enableBusyIndicatorValue = ref(localProps.enableBusyIndicator)
const busyValue = ref(localProps.busy)
const busyIndicatorDelayValue = ref(localProps.busyIndicatorDelay)
const busyIndicatorSizeValue = ref<Ui5BusyIndicatorSize>(localProps.busyIndicatorSize)
const automaticBusyValue = ref(false)
const busyIndicatorVisible = ref(false)
let busyIndicatorDelayTimeout: ReturnType<typeof setTimeout> | undefined
const effectiveBusyValue = computed(() => hierarchy.requests.has(undefined) || busyValue.value || Boolean(enableBusyIndicatorValue.value && (automaticBusyValue.value || bindingValue.value?.loading?.value)))
let lastReportedBusyState = effectiveBusyValue.value
function reportBusyStateChange(busy: boolean) {
  if (busy === lastReportedBusyState)
    return
  lastReportedBusyState = busy
  emitTableEvent('busyStateChanged', { busy })
}
const busyInteractionBlocked = computed(() => busyIndicatorVisible.value)
const rowActionCountValue = ref(localProps.rowActionCount)
const fixedColumnCountValue = ref(localProps.fixedColumnCount)
const fixedRowCountValue = ref(localProps.fixedRowCount)
const fixedBottomRowCountValue = ref(localProps.fixedBottomRowCount)
const thresholdValue = ref(localProps.threshold)
const scrollThresholdValue = ref(localProps.scrollThreshold)
const minAutoRowCountValue = ref(localProps.minAutoRowCount)
const visibleRowCountModeValue = ref(localProps.visibleRowCountMode)
const navigationModeValue = ref<Ui5TableNavigationMode>(localProps.navigationMode === 'Paginator' ? 'Scrollbar' : localProps.navigationMode)
const rowModeAggregationValue = shallowRef<Ui5TableRowMode | Ui5TableRowModeType | null>(localProps.rowMode == null
  ? null
  : typeof localProps.rowMode === 'object' ? toRaw(localProps.rowMode) : localProps.rowMode)
const rowModeValue = shallowRef<Ui5TableRowMode | null>(normalizeTableRowMode(localProps.rowMode))
const rowCountConstraintsValue = shallowRef<Ui5TableRowCountConstraints>({})
const interactiveRowMode = computed(() => rowModeValue.value?.type === 'Interactive'
  || (!rowModeValue.value && visibleRowCountModeValue.value === 'Interactive'))
const rowModeHidesEmptyRows = computed(() => {
  const rowMode = rowModeValue.value
  return (rowMode?.type === 'Fixed' || rowMode?.type === 'Auto') && rowMode.hideEmptyRows === true
})
const contextMenuValue = shallowRef(localProps.contextMenu)
const groupHeaderRowContextMenuValue = shallowRef(localProps.groupHeaderRowContextMenu)
const cellFilterMenu = ref<{ left: number, top: number, column: Ui5TableColumnDefinition, value: string | null | undefined } | null>(null)
const cellFilterMenuElement = ref<HTMLElement | null>(null)
let cellFilterMenuOpener: HTMLElement | null = null
const columnMenu = ref<{ left: number, top: number, column: Ui5TableColumnDefinition, view: 'main' | 'columns', filterValue: string } | null>(null)
const columnMenuElement = ref<HTMLElement | null>(null)
const columnSubmenuElement = ref<HTMLElement | null>(null)
const columnSubmenuStyle = ref<{ left: string, top: string }>()
let columnMenuOpener: HTMLElement | null = null
const defaultColumnMenuAdapters = new WeakMap<Ui5TableColumnDefinition, { openBy: (element: HTMLElement) => void, close: () => void, isOpen: () => boolean }>()
const pluginValues = shallowRef<Ui5TablePluginAdapter[]>([...localProps.plugins])
const dependentValues = shallowRef<unknown[]>([])
const customDataValues = shallowRef<Ui5TableColumnCustomData[]>([])
const layoutDataValue = shallowRef<unknown>(null)
const fieldHelpDisplayValue = shallowRef<unknown>(null)
let writtenCustomDataAttributes = new Set<string>()
interface NativeEventRegistration { eventType: string, handler: EventListener, attachedTo?: HTMLElement }
const browserEventHandlers: Array<NativeEventRegistration & { originalHandler: (...args: never[]) => unknown, listener: unknown }> = []
const eventDelegates: Array<{ delegate: Record<string, unknown>, listener: unknown, handlers: NativeEventRegistration[] }> = []
const allowTextSelectionValue = ref(true)
const dataStateIndicator = computed(() => [...dependentValues.value, ...pluginValues.value].find(plugin => plugin instanceof Ui5DataStateIndicator) as Ui5DataStateIndicator | undefined)
const activeRuntimePlugins = new Set<Ui5TablePluginAdapter>()
const selectionPluginListeners = new Map<Ui5TablePluginAdapter, () => void>()
const tableTypeHierarchy = new Set([
  'sap.ui.table.Table',
  'sap.ui.core.Control',
  'sap.ui.core.Element',
  'sap.ui.base.ManagedObject',
  'sap.ui.base.Object',
])
let runtimePluginHost: Ui5TablePluginHost | undefined
let isUnmounting = false
const destroyedValue = ref(false)
function isA(type: string | string[]) {
  return (Array.isArray(type) ? type : [type]).some(candidate => tableTypeHierarchy.has(candidate))
}
function runtimePluginEnabled(plugin: Ui5TablePluginAdapter) {
  const enabledByMethod = plugin.getEnabled?.()
  if (enabledByMethod !== undefined)
    return enabledByMethod
  const enabled = plugin.enabled
  return typeof enabled === 'boolean' ? enabled : enabled?.value ?? true
}
function runtimePluginActive(plugin: Ui5TablePluginAdapter) {
  return typeof plugin.isActive === 'function' ? plugin.isActive() : runtimePluginEnabled(plugin)
}
function hasRuntimePluginLifecycle(plugin: Ui5TablePluginAdapter) {
  return Boolean(plugin.isApplicable || plugin.onActivate || plugin.onDeactivate)
}
function isPluginAdapter(value: unknown): value is Ui5TablePluginAdapter {
  if (!value || typeof value !== 'object')
    return false
  const plugin = value as Ui5TablePluginAdapter
  return Boolean(plugin.isA || plugin.type || plugin.isApplicable || plugin.onActivate || plugin.onDeactivate || plugin.isSelected || plugin.setSelected)
}
function getPluginAdapters() {
  return [...dependentValues.value, ...pluginValues.value].filter(isPluginAdapter)
}
function setDependentParent(value: unknown, parent: unknown) {
  if (!value || typeof value !== 'object')
    return
  const dependent = value as {
    setParent?: (parent: unknown) => unknown
    setModel?: (model: object | null, name?: string) => unknown
    setBindingContext?: (context: Ui5ModelBindingContext | null, name?: string) => unknown
  }
  dependent.setParent?.(parent)
  if (parent === api) {
    for (const [name, model] of modelContext.getOwnModels()) {
      dependent.setModel?.(model, name)
      dependent.setBindingContext?.(modelContext.getBindingContext(name) ?? null, name)
    }
  }
}
function setPluginParent(plugin: Ui5TablePluginAdapter, parent: unknown) {
  plugin.setParent?.(parent)
  if (parent !== api)
    return

  const managedPlugin = plugin as Ui5TablePluginAdapter & {
    setModel?: (model: object | null, name?: string) => unknown
    setBindingContext?: (context: Ui5ModelBindingContext | null, modelName?: string) => unknown
  }
  for (const [name, model] of modelContext.getOwnModels()) {
    managedPlugin.setModel?.(model, name)
    managedPlugin.setBindingContext?.(modelContext.getBindingContext(name) ?? null, name)
  }
}
function propagateModelToChildren(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  const children = new Set([...dependentValues.value, ...pluginValues.value, contextMenuValue.value, groupHeaderRowContextMenuValue.value, rowModeAggregationValue.value])
  for (const child of children) {
    if (child && typeof child === 'object' && 'setModel' in child && typeof child.setModel === 'function')
      child.setModel(model ?? null, modelName)
  }
}
function propagateBindingContextToChildren(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const children = new Set([...dependentValues.value, ...pluginValues.value, contextMenuValue.value, groupHeaderRowContextMenuValue.value, rowModeAggregationValue.value])
  for (const child of children) {
    if (child && typeof child === 'object' && 'setBindingContext' in child && typeof child.setBindingContext === 'function')
      child.setBindingContext(context ?? null, modelName)
  }
}
function setDependents(values: unknown[]) {
  for (const child of dependentValues.value)
    setDependentParent(child, null)
  const next = [...values]
  for (const child of next)
    setDependentParent(child, api)
  dependentValues.value = next
  return api
}
function getDependents() {
  return [...dependentValues.value]
}
function addDependent(value: unknown, index?: number) {
  if (value == null)
    return api
  const next = [...dependentValues.value]
  const existingIndex = next.indexOf(value)
  if (existingIndex >= 0)
    next.splice(existingIndex, 1)
  const position = index == null ? next.length : Math.max(0, Math.min(Math.trunc(index), next.length))
  next.splice(position, 0, value)
  setDependentParent(value, api)
  dependentValues.value = next
  return api
}
function removeDependent(valueOrIndex: unknown) {
  const index = typeof valueOrIndex === 'number' ? Math.trunc(valueOrIndex) : dependentValues.value.indexOf(valueOrIndex)
  if (index < 0 || index >= dependentValues.value.length)
    return null
  const next = [...dependentValues.value]
  const [removed] = next.splice(index, 1)
  setDependentParent(removed, null)
  dependentValues.value = next
  return removed ?? null
}
function removeAllDependents() {
  const removed = getDependents()
  removed.forEach(child => setDependentParent(child, null))
  dependentValues.value = []
  return removed
}
function destroyDependents() {
  for (const dependent of removeAllDependents()) {
    if (dependent && typeof dependent === 'object' && typeof (dependent as { destroy?: unknown }).destroy === 'function')
      (dependent as { destroy: () => unknown }).destroy()
  }
  return api
}
function runtimePluginDescription(plugin: Ui5TablePluginAdapter) {
  if (typeof plugin.toString === 'function' && plugin.toString !== Object.prototype.toString)
    return plugin.toString()
  return `Element ${plugin.type || 'sap.ui.table.plugins.PluginBase'}#${plugin.id ?? ''}`
}
function syncRuntimePlugins(table: Ui5TablePluginHost) {
  syncSelectionPluginListeners()
  const plugins = getPluginAdapters().filter(hasRuntimePluginLifecycle)
  const enabledPlugins = new Set(plugins.filter(runtimePluginEnabled))

  for (const plugin of activeRuntimePlugins) {
    if (!enabledPlugins.has(plugin)) {
      activeRuntimePlugins.delete(plugin)
      if (plugin.isActive?.() !== false)
        plugin.onDeactivate?.(table)
    }
  }

  for (const plugin of enabledPlugins) {
    if (activeRuntimePlugins.has(plugin))
      continue
    if (plugin.isApplicable && !plugin.isApplicable(table))
      throw new Error(`${runtimePluginDescription(plugin)} is not applicable to ${table.toString?.() ?? `Element sap.ui.table.Table#${getId()}`}`)

    activeRuntimePlugins.add(plugin)
    if (plugin.isActive?.() !== true)
      plugin.onActivate?.(table)
  }
}
function deactivateRuntimePlugins(table: Ui5TablePluginHost) {
  for (const plugin of activeRuntimePlugins) {
    activeRuntimePlugins.delete(plugin)
    if (plugin.setParent && typeof plugin.isActive === 'function')
      setPluginParent(plugin, null)
    // Native PluginBase deactivates from setParent(null); plain adapters may only use setParent for ownership.
    if (typeof plugin.isActive !== 'function' || plugin.isActive())
      plugin.onDeactivate?.(table)
  }
  for (const [plugin, handler] of selectionPluginListeners) {
    plugin.detachSelectionChange?.(handler)
    selectionPluginListeners.delete(plugin)
  }
}
const dataStateMessageSeverity: Record<ODataMessage['severity'], number> = { Error: 0, Warning: 1, Success: 2, Information: 3, None: 4 }
const allDataStateMessages = computed(() => {
  const binding = bindingValue.value
  const indicator = dataStateIndicator.value
  if (!indicator?.enabled.value)
    return []
  const messages = binding?.messages?.value ?? []
  const error = binding?.error?.value
  const allMessages = error && !messages.some(message => message.message === error.message)
    ? [...messages, {
        id: 'binding-error',
        code: '',
        message: error.message,
        additionalTargets: [],
        severity: 'Error' as const,
        technical: true,
        persistent: false,
        source: 'body' as const,
        requestPath: binding.getPath?.() ?? '',
        status: error instanceof Error && 'status' in error && typeof error.status === 'number' ? error.status : 0,
      }]
    : messages
  return allMessages
})
const currentDataStateMessages = computed(() => {
  const indicator = dataStateIndicator.value
  const allMessages = [...allDataStateMessages.value].sort((first, second) => dataStateMessageSeverity[first.severity] - dataStateMessageSeverity[second.severity])
  const filter = indicator?.filter.value
  return filter ? allMessages.filter(message => filter(message, componentInstance?.exposed ?? componentInstance)) : allMessages
})
const dataStateMessages = shallowRef<ODataMessage[]>([])
const dataStateModelMessages = shallowRef<ODataMessage[]>([])
function dataStateMessageSignature(messages: ODataMessage[]) {
  return JSON.stringify(messages.map(({ id, code, message, target, additionalTargets, severity, technical, persistent, source, requestPath, status }) => [id, code, message, target, additionalTargets, severity, technical, persistent, source, requestPath, status]))
}
function processDataStateMessages(filteredMessages: ODataMessage[] = currentDataStateMessages.value, messages: ODataMessage[] = allDataStateMessages.value) {
  const indicator = dataStateIndicator.value
  const previousMessages = dataStateModelMessages.value
  const currentMessages = [...messages].sort((first, second) => dataStateMessageSeverity[first.severity] - dataStateMessageSeverity[second.severity])
  const oldMessages = [...previousMessages].sort((first, second) => dataStateMessageSeverity[first.severity] - dataStateMessageSeverity[second.severity])
  const allMessages = [...new Set([...currentMessages, ...oldMessages])]
  const dataStateProperties: Record<string, unknown> = {
    controlMessages: [],
    invalidValue: undefined,
    laundering: false,
    messages: [],
    modelMessages: messages,
    originalValue: undefined,
    value: undefined,
  }
  const dataState = {
    getProperty: (name: string) => dataStateProperties[name],
    getMessages: () => currentMessages,
    getAllMessages: () => allMessages,
    getModelMessages: () => messages,
    getControlMessages: () => [],
    getValue: () => undefined,
    getOriginalValue: () => undefined,
    getInvalidValue: () => undefined,
    isDirty: () => false as const,
    isControlDirty: () => false as const,
    isLaundering: () => false as const,
    getChanges: () => {
      const changes: Partial<{
        messages: { value: ODataMessage[], oldValue: ODataMessage[] }
        modelMessages: { value: ODataMessage[], oldValue: ODataMessage[] }
      }> = {}
      if (dataStateMessageSignature(messages) !== dataStateMessageSignature(previousMessages))
        changes.modelMessages = { value: messages, oldValue: previousMessages }
      if (currentMessages.length || oldMessages.length)
        changes.messages = { value: currentMessages, oldValue: oldMessages }
      return changes
    },
  }
  const shouldDisplay = !indicator || indicator.fireDataStateChange({ dataState, filteredMessages })
  dataStateModelMessages.value = [...messages]
  if (!shouldDisplay)
    return
  dataStateMessages.value = filteredMessages
  if (indicator)
    indicator.dismissed.value = false
}
const dataStateMessage = computed(() => {
  const indicator = dataStateIndicator.value
  if (!indicator?.enabled.value || indicator.dismissed.value)
    return undefined
  if (indicator.manualMessage.value)
    return indicator.manualMessage.value
  const messages = dataStateMessages.value
  if (!messages.length)
    return undefined

  if (messages.length === 1) {
    const [message] = messages
    return message ? { text: message.message, type: message.severity === 'None' ? 'Information' : message.severity } : undefined
  }

  const severities = new Set(messages.map(message => message.severity))
  const type = severities.has('Error') && severities.has('Warning')
    ? 'Issue'
    : severities.has('Error')
      ? 'Error'
      : severities.has('Warning')
        ? 'Warning'
        : 'Notification'
  const textKey = `DATASTATE_${type.toUpperCase()}` as keyof typeof gridTableMessages.value
  const firstSeverity = messages[0]?.severity
  const stripType = firstSeverity && firstSeverity !== 'None' ? firstSeverity : 'Information'
  return { text: gridTableMessages.value[textKey], type: stripType }
})
const dataStateMessageId = `ui5-grid-table-${componentInstance?.uid ?? 0}-data-state-message`
const dataStateFilterInfoId = `${dataStateMessageId}-filter-info`
const ariaSelectionDescriptionId = computed(() => `${localProps.id ?? `ui5-grid-table-${componentInstance?.uid ?? 0}`}-ariaselection`)
const ariaSelectionDescription = computed(() => selectionMode.value === 'Single'
  ? gridTableMessages.value.TBL_TABLE_SELECTION_SINGLE
  : gridTableMessages.value.TBL_TABLE_SELECTION_MULTI)
const tableDomId = computed(() => localProps.id ?? `ui5-grid-table-${componentInstance?.uid ?? 0}`)
const ariaInvalidDescriptionId = computed(() => `${tableDomId.value}-ariainvalid`)
const ariaFixedColumnId = computed(() => `${tableDomId.value}-ariafixedcolumn`)
const ariaRequiredColumnId = computed(() => `${tableDomId.value}-ariarequired`)
const overlayTitleId = computed(() => `${tableDomId.value}-title`)
const overlayAriaLabelledBy = computed(() => [
  ...localProps.ariaLabelledBy,
  titleValue.value || slots.title ? overlayTitleId.value : undefined,
  ariaInvalidDescriptionId.value,
].filter(Boolean).join(' '))
function rootAriaDescribedBy(existing: unknown) {
  const ids = typeof existing === 'string' ? existing.trim().split(/\s+/).filter(Boolean) : []
  if (selectionMode.value !== 'None')
    ids.push(ariaSelectionDescriptionId.value)
  const uniqueIds = [...new Set(ids)]
  return uniqueIds.length ? uniqueIds.join(' ') : undefined
}
const rootAriaLabelledBy = computed(() => {
  const ids = [...localProps.ariaLabelledBy]
  if (titleValue.value || slots.title)
    ids.push(overlayTitleId.value)
  if (dataStateMessage.value)
    ids.push(dataStateMessageId)
  const uniqueIds = [...new Set(ids)]
  return uniqueIds.length ? uniqueIds.join(' ') : undefined
})
const dataStateFilteringAvailable = computed(() => Boolean(
  dataStateIndicator.value?.enabled.value
  && dataStateIndicator.value.enableFiltering.value
  && bindingValue.value?.messageFilterAvailable?.value !== false
  && bindingValue.value?.requestFilterForMessages
  && bindingValue.value.applyMessageFilter
  && bindingValue.value.clearMessageFilter,
))
const dataStateFilterLinkText = computed(() => dataStateIndicator.value?.isFiltering()
  ? gridTableMessages.value.DATASTATE_CLEAR_FILTER
  : gridTableMessages.value.DATASTATE_FILTER_ITEMS)
const dataStateFilterInfoText = computed(() => {
  const type = dataStateMessage.value?.type.toUpperCase()
  const key = `DATASTATE_FILTERED_BY_${type}` as keyof typeof gridTableMessages.value
  return gridTableMessages.value[key] ?? gridTableMessages.value.DATASTATE_FILTERED_BY_NOTIFICATION
})
const dataStateFilterSignature = computed(() => dataStateMessages.value
  .map(message => [message.message, message.severity, message.target, ...message.additionalTargets].join('|'))
  .sort()
  .join('\u001f'))
async function clearDataStateFilter(binding = bindingValue.value, indicator = dataStateIndicator.value) {
  if (!indicator?.isFiltering())
    return
  indicator.setFiltering(false)
  if (!indicator.fireClearFilter())
    return
  await binding?.clearMessageFilter?.()
}
async function refreshDataStateFilter() {
  const indicator = dataStateIndicator.value
  const binding = bindingValue.value
  if (!indicator?.isFiltering() || !binding)
    return
  const filter = await binding.requestFilterForMessages?.(message => !indicator.filter.value || indicator.filter.value(message, componentInstance?.exposed ?? componentInstance))
  if (filter)
    await binding.applyMessageFilter?.(filter)
  else
    await clearDataStateFilter(binding, indicator)
}
async function toggleDataStateFilter() {
  const indicator = dataStateIndicator.value
  const binding = bindingValue.value
  if (!indicator || !binding || !dataStateFilteringAvailable.value)
    return

  if (indicator.isFiltering()) {
    await clearDataStateFilter(binding, indicator)
    return
  }

  const filter = await binding.requestFilterForMessages?.(message => !indicator.filter.value || indicator.filter.value(message, componentInstance?.exposed ?? componentInstance))
  if (!filter)
    return
  indicator.setFiltering(true)
  if (!indicator.fireApplyFilter({ filter, revert: () => clearDataStateFilter(binding, indicator) }))
    return
  await binding.applyMessageFilter?.(filter)
}
watch(() => [dataStateIndicator.value?.enabled.value, dataStateIndicator.value?.enableFiltering.value], ([enabled, filtering]) => {
  if ((!enabled || !filtering) && dataStateIndicator.value?.isFiltering())
    void clearDataStateFilter().catch(() => {})
})
watch(bindingValue, (_binding, previousBinding) => {
  if (previousBinding && !hasSelectionPlugin())
    clearSelectionState(true)
  void clearDataStateFilter(previousBinding).catch(() => {})
}, { flush: 'sync' })
watch(dataStateIndicator, (_indicator, previousIndicator) => {
  void clearDataStateFilter(bindingValue.value, previousIndicator).catch(() => {})
})
watch(currentDataStateMessages, messages => processDataStateMessages(messages), { deep: true, immediate: true })
watch(dataStateFilterSignature, () => {
  if (dataStateIndicator.value?.isFiltering())
    void refreshDataStateFilter().catch(() => {})
})
watch(() => dataStateIndicator.value?.refreshRevision.value, () => {
  processDataStateMessages()
})
const dragDropConfigValues = shallowRef<Ui5TableDragDropConfig[]>([...localProps.dragDropConfig])
const creationRowValue = shallowRef<VNodeChild | null>(localProps.creationRow)
const rowActionTemplateValue = shallowRef<Ui5TableRowActionTemplate | null>(localProps.rowActionTemplate)
const rowSettingsTemplateValue = shallowRef<Ui5TableRowSettingsTemplate | null>(localProps.rowSettingsTemplate)
const rowActionCount = computed(() => rowActionCountValue.value)
const hasRowActions = computed(() => rowActionCount.value > 0 && (rowActionTemplateValue.value != null || slots.rowAction != null))
function autoRowCountBounds() {
  const autoRowMode = rowModeValue.value?.type === 'Auto' ? rowModeValue.value : null
  const minRowCount = Math.max(0, Math.trunc(autoRowMode?.minRowCount ?? (autoRowMode ? 5 : minAutoRowCountValue.value)))
  const configuredMax = autoRowMode?.maxRowCount ?? -1
  const maxRowCount = configuredMax < 0 ? Number.POSITIVE_INFINITY : Math.max(0, Math.trunc(configuredMax))
  return { min: Math.min(minRowCount, maxRowCount), max: maxRowCount }
}
function clampAutoRowCount(count: number) {
  const { min, max } = autoRowCountBounds()
  return Math.max(min, Math.min(max, Math.max(0, Math.floor(count))))
}
const interactiveMinRowCount = computed(() => {
  if (rowModeValue.value?.type === 'Interactive')
    return Math.max(0, Math.trunc(rowModeValue.value.minRowCount ?? 5))
  if (!rowModeValue.value && visibleRowCountModeValue.value === 'Interactive')
    return Math.max(0, Math.trunc(minAutoRowCountValue.value))
  return 0
})
const visibleRowCount = computed(() => {
  const rowMode = rowModeValue.value
  if (visibleRowCountOverride.value != null)
    return Math.max(1, Math.floor(visibleRowCountOverride.value))
  if (rowMode?.type === 'Fixed')
    return Math.max(0, Math.floor(rowMode.rowCount ?? 10))
  if (rowMode?.type === 'Interactive')
    return Math.max(interactiveMinRowCount.value, Math.max(0, Math.floor(interactiveRowCountOverride.value ?? rowMode.rowCount ?? 10)))
  if (!rowMode && visibleRowCountModeValue.value === 'Interactive')
    return Math.max(interactiveMinRowCount.value, Math.max(0, Math.floor(interactiveRowCountOverride.value ?? localProps.visibleRowCount)))
  if (rowMode?.type === 'Auto' || (!rowMode && visibleRowCountModeValue.value === 'Auto'))
    return clampAutoRowCount(autoVisibleRowCount.value)
  return Math.max(1, Math.floor(localProps.visibleRowCount))
})
function totalDataRowCount() {
  if (hierarchySource.value)
    return items.value.length
  const length = bindingValue.value?.getLength?.() ?? bindingValue.value?.length?.value
  if (typeof length === 'number' && Number.isFinite(length) && length >= 0)
    return length + aggregationTotals.value.length
  return displayRows.value.length
}
const standardizedRowCounts = computed(() => {
  const rowMode = rowModeValue.value
  const configuredCount = visibleRowCount.value
  const count = rowModeHidesEmptyRows.value
    ? Math.min(configuredCount, totalDataRowCount())
    : configuredCount
  const fixedTop = rowMode ? rowMode.fixedTopRowCount ?? 0 : fixedRowCountValue.value
  const fixedBottom = (rowMode ? rowMode.fixedBottomRowCount ?? 0 : fixedBottomRowCountValue.value) + aggregationTotals.value.length
  return computeStandardizedRowCounts(count, fixedTop, fixedBottom, rowCountConstraintsValue.value)
})
const rowModePlaceholderHeight = computed(() => rowModeHidesEmptyRows.value
  ? Math.max(0, visibleRowCount.value - standardizedRowCounts.value.count) * effectiveRowHeight.value
  : 0)
const firstVisibleRow = ref(Math.max(0, localProps.firstVisibleRow))
let firstVisibleRowChangeWasScroll = false
const verticalScrollbar = ref<HTMLElement | null>(null)
const horizontalScrollArea = ref<HTMLElement | null>(null)
const horizontalScrollbarHeight = ref(0)
const horizontalContentOverflow = ref(false)
const scrollHandleVisible = ref(false)
const scrollHandleTop = ref(0)
const touchScrollActive = ref(false)
let scrollHandleHideTimeout: ReturnType<typeof setTimeout> | undefined
let touchScrollEndTimeout: ReturnType<typeof setTimeout> | undefined
let scrollHandleDragCleanup: (() => void) | undefined

watch([horizontalScrollArea, () => props.horizontalScrollOffset], ([area, offset]) => {
  if (area && offset !== undefined && area.scrollLeft !== offset)
    area.scrollLeft = offset
}, { flush: 'post' })

function onHorizontalScroll() {
  closeCellFilterMenu()
  const offset = horizontalScrollArea.value?.scrollLeft
  if (props.horizontalScrollOffset !== undefined && offset !== undefined && offset !== props.horizontalScrollOffset)
    emit('update:horizontalScrollOffset', offset)
}
const displayRows = computed<DisplayRow[]>(() => {
  let entries = items.value.map((row, sourceIndex) => ({ row, sourceIndex }))
  if (!externalBindingOwnsRows.value && !treeRowState.value) {
    if (filterCriteria.value.length) {
      // Operator and needle are resolved once per criterion instead of once per row.
      const rowPredicates = filterCriteria.value.map((criterion) => {
        const needle = String(criterion.value ?? '').toLocaleLowerCase()
        const numericNeedle = Number(needle)
        const operator = criterion.operator.toLowerCase()
        const textOf = (row: DataRow) => String(getPathValue(row, criterion.property) ?? '').toLocaleLowerCase()
        switch (operator) {
          case 'eq': case 'equals': case '=': return (row: DataRow) => textOf(row) === needle
          case 'startswith': return (row: DataRow) => textOf(row).startsWith(needle)
          case 'endswith': return (row: DataRow) => textOf(row).endsWith(needle)
          case 'ne': case '!=': return (row: DataRow) => textOf(row) !== needle
          case 'gt': case '>': return (row: DataRow) => Number(textOf(row)) > numericNeedle
          case 'ge': case '>=': return (row: DataRow) => Number(textOf(row)) >= numericNeedle
          case 'lt': case '<': return (row: DataRow) => Number(textOf(row)) < numericNeedle
          case 'le': case '<=': return (row: DataRow) => Number(textOf(row)) <= numericNeedle
          case 'bt': {
            const compare = (left: unknown, right: unknown) => {
              if (left instanceof Date || right instanceof Date)
                return new Date(left as string | number | Date).getTime() - new Date(right as string | number | Date).getTime()
              if (typeof left === 'number' || typeof right === 'number')
                return Number(left) - Number(right)
              return String(left ?? '').localeCompare(String(right ?? ''), undefined, { sensitivity: 'base' })
            }
            return (row: DataRow) => {
              const actual = getPathValue(row, criterion.property)
              return compare(actual, criterion.value) >= 0 && compare(actual, criterion.value2) <= 0
            }
          }
          default: return (row: DataRow) => textOf(row).includes(needle)
        }
      })
      entries = entries.filter(({ row }) => rowPredicates.every(predicate => predicate(row)))
    }
    const groupedSortCriterion = clientGroupingColumn.value && clientGroupingProperty.value
      ? [{ property: clientGroupingProperty.value, order: 'Ascending' as const, column: clientGroupingColumn.value }]
      : []
    const effectiveSortCriteria = [
      ...groupedSortCriterion,
      ...sortCriteria.value.filter(criterion => criterion.property !== clientGroupingProperty.value),
    ]
    for (const criterion of [...effectiveSortCriteria].reverse()) {
      const direction = criterion.order === 'Ascending' ? 1 : -1
      // Sort keys are read once per row (not twice per comparison), then an index array is
      // sorted. Array#sort is stable, so ties keep their previous order as before.
      const sortKeys = entries.map(entry => getPathValue(entry.row, criterion.property))
      const sortedPositions = sortKeys.map((_, position) => position).sort((a, b) => {
        const first = sortKeys[a]
        const second = sortKeys[b]
        if (first == null && second == null)
          return 0
        if (first == null)
          return -direction
        if (second == null)
          return direction
        if (typeof first === 'number' && typeof second === 'number')
          return (first - second) * direction
        return gridSortCollator.compare(String(first), String(second)) * direction
      })
      entries = sortedPositions.map(position => entries[position]!)
    }
  }
  const aggregation = externalBindingOwnsRows.value ? bindingValue.value?.getAggregation?.() : undefined
  const dataRows = entries.map((entry, index): DisplayRow => {
    const row = entry.row
    const tree = treeRowState.value?.(entry.sourceIndex)
    const level = typeof row['@$ui5.node.level'] === 'number' ? row['@$ui5.node.level'] as number : 1
    const isTotal = row['@$ui5.node.isTotal'] === true
    const expanded = row['@$ui5.node.isExpanded']
    const summary = props.summaryRow?.(row) === true || Boolean(aggregation && isTotal && (level === 0 || expanded === undefined))
    const groupHeader = Boolean(aggregation && !summary && level > 0 && expanded !== undefined)
    const groupPath = groupHeader ? aggregation?.groupLevels?.[level - 1] : undefined
    const formatter = aggregationView.value?.view.groupHeaderFormatter
    const context = formatter && groupPath ? bindingValue.value?.contexts?.value[entry.sourceIndex] ?? bindingValue.value?.getContextByIndex?.(entry.sourceIndex) ?? undefined : undefined
    const groupName = groupPath
      ? formatter?.(context, groupPath)
      ?? String(getPathValue(row, groupPath) ?? '')
      : undefined
    return {
      ...entry,
      index,
      slotIndex: index,
      ...(tree ? { tree, rowLevel: tree.level } : {}),
      ...(summary ? { summary: true, rowLevel: level + 1 } : {}),
      ...(groupHeader ? { groupHeader: true, rowLevel: level, groupName, groupExpanded: expanded === true } : {}),
    }
  })
  if (aggregation && aggregationView.value) {
    for (const row of aggregationTotals.value) {
      const index = dataRows.length
      dataRows.push({ row, sourceIndex: -1, index, slotIndex: index, summary: true, rowLevel: 1, aggregationTotal: true })
    }
    return dataRows
  }
  if (treeRowState.value || !clientGroupingColumn.value || !clientGroupingProperty.value)
    return dataRows

  const groupedRows: DisplayRow[] = []
  let offset = 0
  while (offset < dataRows.length) {
    const first = dataRows[offset]!
    const value = getPathValue(first.row, clientGroupingProperty.value)
    const groupKey = groupKeyFor(value)
    let end = offset + 1
    while (end < dataRows.length && groupKeyFor(getPathValue(dataRows[end]!.row, clientGroupingProperty.value)) === groupKey)
      end++

    const groupCount = end - offset
    const expanded = !collapsedGroupKeys.value.has(groupKey)
    groupedRows.push({
      row: first.row,
      sourceIndex: first.sourceIndex,
      index: groupedRows.length,
      slotIndex: groupedRows.length,
      groupHeader: true,
      groupKey,
      groupName: String(value ?? ''),
      groupCount,
      groupExpanded: expanded,
    })
    if (expanded) {
      for (let index = offset; index < end; index++) {
        const entry = dataRows[index]!
        groupedRows.push({ ...entry, index: groupedRows.length, slotIndex: groupedRows.length })
      }
    }
    offset = end
  }
  return groupedRows
})
const isTreeGrid = computed(() => Boolean(treeRowState.value || (groupingColumn.value && groupingProperty.value))
  || Boolean(externalBindingOwnsRows.value && bindingValue.value?.getAggregation?.())
  || displayRows.value.some(entry => entry.groupHeader || entry.rowLevel != null))
const clientBinding: Ui5TableBindingLike<DataRow> = {
  getLength: () => displayRows.value.length,
  getPath: () => localProps.rowsPath,
  getContexts: (start = 0, length = displayRows.value.length) => displayRows.value.slice(start, start + length).map(({ row, sourceIndex }) => ({
    getPath: () => `${localProps.rowsPath.replace(/\/$/, '')}/${sourceIndex}`,
    getObject: () => row,
    getProperty: (path: string) => getPathValue(row, path),
  })),
  getContextByIndex: (index: number) => contextForIndex(index),
  sort: (sorters: unknown = []) => {
    const next = Array.isArray(sorters) ? sorters as Array<{ path?: string, descending?: boolean }> : []
    sortCriteria.value = next.flatMap((sorter) => {
      const column = registeredColumnList.value.find(item => item.sortProperty === sorter.path || item.property === sorter.path)
      return column && sorter.path ? [{ property: sorter.path, order: sorter.descending ? 'Descending' as const : 'Ascending' as const, column }] : []
    })
  },
  filter: (filters: unknown = []) => {
    const next = Array.isArray(filters) ? filters as Array<{ path?: string, operator?: string, value1?: unknown, value2?: unknown }> : []
    filterCriteria.value = next.flatMap((filter) => {
      const column = registeredColumnList.value.find(item => item.filterProperty === filter.path || item.property === filter.path)
      return column && filter.path ? [{ property: filter.path, value: filter.value1 ?? '', value2: filter.value2, operator: filter.operator || 'Contains', column }] : []
    })
  },
}
const verticalScrollbarRequired = computed(() => !pageNavigation.value && displayRows.value.length > visibleRowCount.value)
const rowContextsAvailable = computed(() => {
  const binding = bindingValue.value
  if (!binding || !externalBindingOwnsRows.value || typeof binding.isLengthFinal !== 'function' || binding.isLengthFinal())
    return true
  return Boolean(binding.contexts?.value.some(Boolean) || binding.getAllCurrentContexts?.().some(Boolean))
})
// A page may start anywhere: the last page shows the remaining rows instead of sliding back to a full window.
const maxFirstVisibleRow = computed(() => Math.max(0, displayRows.value.length - (pageNavigation.value ? 1 : visibleRowCount.value)))
const noDataDisabled = computed(() => rowModeHidesEmptyRows.value && columns.value.length > 0)
const showNoDataMessage = computed(() => !displayRows.value.length && localProps.showNoData && !noDataDisabled.value && rowContextsAvailable.value)
const hasRequiredColumnHeader = computed(() => columns.value.some(headerLabelIsRequired))
const ariaRowCount = computed(() => {
  const dataRowCount = Math.max(displayRows.value.length, totalDataRowCount())
  const noDataVisible = columns.value.length === 0
    || (localProps.showNoData && !noDataDisabled.value && dataRowCount === 0)
  const contentRowCount = noDataVisible
    ? 0
    : Math.max(dataRowCount, standardizedRowCounts.value.count)
  return accessibleHeaderRowCount.value + contentRowCount
})
const visibleRows = computed<DisplayRow[]>(() => {
  const sourceRows = displayRows.value
  const { fixedTop, scrollable, fixedBottom } = standardizedRowCounts.value
  const count = standardizedRowCounts.value.count
  if (sourceRows.length === 0)
    return []
  if (sourceRows.length <= count) {
    const entries = sourceRows.slice(0, count)
    const topCount = Math.min(fixedTop, entries.length)
    const bottomCount = Math.min(fixedBottom, entries.length - topCount)
    const topRows = entries.slice(0, topCount)
    const middleRows = entries.slice(topCount, entries.length - bottomCount)
    const bottomRows = bottomCount > 0 ? entries.slice(entries.length - bottomCount) : []
    const emptyRows = Array.from({ length: Math.max(0, count - entries.length) }, () => ({
      row: {},
      sourceIndex: -1,
      index: -1,
      slotIndex: 0,
      empty: true,
    }))
    return [...topRows, ...middleRows, ...emptyRows, ...bottomRows].map((entry, slotIndex) => ({ ...entry, slotIndex }))
  }

  const topRows = sourceRows.slice(0, fixedTop)
  const middleStart = firstVisibleRow.value + fixedTop
  const middleRows = sourceRows.slice(middleStart, middleStart + scrollable)
  const bottomRows = fixedBottom > 0 ? sourceRows.slice(sourceRows.length - fixedBottom) : []
  // The last page keeps the table height with empty rows, as a table with fewer rows than visibleRowCount does.
  const pageFill = pageNavigation.value
    ? Array.from({ length: Math.max(0, scrollable - middleRows.length) }, () => ({ row: {}, sourceIndex: -1, index: -1, slotIndex: 0, empty: true }))
    : []
  return [...topRows, ...middleRows, ...pageFill, ...bottomRows].map((entry, slotIndex) => ({ ...entry, slotIndex }))
})
const verticalScrollContentHeight = computed(() => Math.min(
  Math.max(displayRows.value.length, visibleRowCount.value) * effectiveRowHeight.value,
  MAX_VERTICAL_SCROLL_HEIGHT,
))
const verticalScrollViewportHeight = computed(() => visibleRowCount.value * effectiveRowHeight.value)
const verticalScrollRange = computed(() => Math.max(0, verticalScrollContentHeight.value - verticalScrollViewportHeight.value))
const verticalScrollRowFraction = computed(() => verticalScrollRange.value / Math.max(1, maxFirstVisibleRow.value))
const scrollHandleLabel = computed(() => {
  const { fixedTop, scrollable } = standardizedRowCounts.value
  const first = firstVisibleRow.value + fixedTop + 1
  const last = Math.min(totalDataRowCount(), first + scrollable - 1)
  const range = `Rows ${first} - ${Math.max(first, last)}`
  return bindingValue.value?.isLengthFinal?.() === false ? range : `${range} of ${totalDataRowCount()}`
})
// Shallow: every update replaces the Set, so Vue does not need to wrap it (and every
// membership check) in a reactive proxy.
const selectedKeys = shallowRef(new Set<number>())
const selectedLeadIndex = ref(-1)
const selectedIndexPropertyValue = ref(localProps.selectedIndex)
const pluginSelectedIndices = shallowRef<number[] | null>(null)
let keyboardRangeSelection: KeyboardRangeSelection | null = null
let tableActionModeActive = false
const selectedIndices = computed(() => pluginSelectedIndices.value ?? [...selectedKeys.value].sort((first, second) => first - second))
// O(1) membership for the template and toggles; `selectedIndices` stays the sorted array for events/API.
const selectedIndexSet = computed<ReadonlySet<number>>(() => pluginSelectedIndices.value ? new Set(pluginSelectedIndices.value) : selectedKeys.value)
const selectableRowIndices = computed(() => displayRows.value.flatMap((entry, index) => entry.groupHeader || entry.summary ? [] : [index]))
const selectAllIndices = computed(() => externalBindingOwnsRows.value && !bindingValue.value?.getAggregation?.()
  ? Array.from({ length: Math.max(0, selectionDataCount.value ?? 0) }, (_, index) => index)
  : selectableRowIndices.value)
const allRowsSelected = computed(() => {
  const currentSelectedIndices = selectedIndexSet.value
  const plugin = getSelectionPlugin()
  if (plugin?.getSelectedCount) {
    const selectableCount = plugin.getSelectableCount?.()
      ?? (externalBindingOwnsRows.value ? selectionDataCount.value : selectAllIndices.value.length)
    return typeof selectableCount === 'number'
      && Number.isFinite(selectableCount)
      && selectableCount > 0
      && plugin.getSelectedCount() === selectableCount
  }
  if (externalBindingOwnsRows.value && !bindingValue.value?.getAggregation?.()
    && currentSelectedIndices.size < (selectionDataCount.value ?? 0)) {
    return false
  }
  const selectableIndices = selectAllIndices.value
  // A selection smaller than the selectable set can never cover it; otherwise membership is O(1).
  return selectableIndices.length > 0
    && currentSelectedIndices.size >= selectableIndices.length
    && selectableIndices.every(index => currentSelectedIndices.has(index))
})
let lastEmittedSelection: ReadonlySet<number> = new Set<number>()
let lastEmittedLeadIndex = -1
const rowHighlights = computed(() => displayRows.value.some(entry => rowSettingsHighlight(entry) !== 'None'))
const rowNavigationIndicators = computed(() => displayRows.value.some(entry => rowSettingsNavigated(entry)))
const rowSettingsAccessibleId = computed(() => tableDomId.value)
const rowNavigatedTextId = computed(() => `${rowSettingsAccessibleId.value}-rownavigatedtext`)
const groupMode = computed(() => groupingColumn.value != null || displayRows.value.some(entry => entry.groupHeader))
const rowHeaderVisible = computed(() => groupMode.value
  || (selectionMode.value !== 'None' && localProps.selectionBehavior !== 'RowOnly')
  || rowHighlights.value)
const showHeaderSelector = computed(() => {
  const plugin = getSelectionPlugin()
  if (!plugin)
    return localProps.enableSelectAll
  if (!runtimePluginActive(plugin))
    return false
  const configured = plugin.showHeaderSelector
  return typeof configured === 'boolean' ? configured : configured?.value ?? true
})
const headerlessSelection = computed(() => props.selectionHeaderOnly && !localProps.columnHeaderVisible)
const showSelectionHeaderOnly = computed(() => headerlessSelection.value && rowHeaderVisible.value && selectionMode.value === 'MultiToggle' && showHeaderSelector.value)
const accessibleHeaderRowCount = computed(() => headerRowCount.value + extraHeaderRowCount.value + Number(showSelectionHeaderOnly.value))
const selectionHeaderDisabled = computed(() => (showSelectionHeaderOnly.value || props.selectAllRequiresFinalCount)
  && (selectionDataCount.value === 0 || bindingValue.value?.isLengthFinal?.() === false))
const selectorWidth = computed(() => {
  if (!rowHeaderVisible.value)
    return 0
  if (selectionMode.value === 'None' && !groupMode.value)
    return rowHighlights.value ? 7 : 0
  if (localProps.selectionBehavior === 'RowOnly' && !groupMode.value)
    return rowHighlights.value ? 7 : 0
  return GRID_SELECTOR_WIDTH_BY_DENSITY[tableDensity.value] + (rowHighlights.value ? 7 : 0)
})
function cssWidthPixels(width: string | null | undefined, fallback = 160) {
  if (!width)
    return fallback
  const match = width.trim().match(/^([\d.]+)(px|rem|em)?$/)
  if (!match)
    return fallback
  const value = Number(match[1])
  return match[2] === 'rem' || match[2] === 'em' ? value * 16 : value
}
/**
 * Column#minWidth for width-auto columns: the remaining width is shared among them but not below their minWidth; the
 * table grows wider instead and scrolls horizontally. Only set when an auto column declares a minWidth.
 */
const tableMinWidthStyle = computed(() => {
  const autoColumns = columns.value.filter(column => !column.width || column.width.trim() === 'auto')
  const minimum = autoColumns.reduce((largest, column) => Math.max(largest, column.minWidth ?? 0), 0) * autoColumns.length
  if (!minimum)
    return undefined
  const fixed = columns.value.flatMap(column => column.width && column.width.trim() !== 'auto' && !column.width.trim().endsWith('%') ? [column.width.trim()] : [])
  return { minWidth: `max(100%, calc(${[...fixed, `${minimum}px`].join(' + ')}))` }
})
function columnStyle(column: Ui5TableColumnDefinition, index: number, header = false) {
  const firstColumnAdjustment = !rowHeaderVisible.value ? 8 : 0
  const width = column.width && index === 0 && firstColumnAdjustment && /^(?:[\d.]+(?:px|rem|em|%)|calc\(.+\))$/i.test(column.width.trim())
    ? `calc(${column.width} + ${firstColumnAdjustment}px)`
    : column.width
  const style: Record<string, string | number> = width ? { width } : {}
  if (indexOfColumn(column) < computedFixedColumnCount.value) {
    // The scroll viewport already starts after the separate row-selector strip.
    const fixedOffset = index > 0 && !rowHeaderVisible.value ? 8 : 0
    const previousWidth = columns.value.slice(0, index).reduce((total, item) => total + cssWidthPixels(item.width, item.minWidth || 160), 0)
    style.position = 'sticky'
    style.left = `${fixedOffset + previousWidth}px`
    style.zIndex = header ? 6 : 2
    style.backgroundColor = 'inherit'
  }
  return Object.keys(style).length ? style : undefined
}
const CELL_JUSTIFY_CONTENT: Record<string, string> = { Begin: 'flex-start', Left: 'flex-start', Center: 'center', End: 'flex-end', Right: 'flex-end' }
interface GridColumnLayout {
  column: Ui5TableColumnDefinition
  orderedIndex: number
  isLast: boolean
  alignClass: string
  cellStyle: Record<string, string | number>
  navigatedCellStyle: Record<string, string | number>
  innerStyle: Record<string, string>
}
// Per-column body cell layout, computed once per column/density change instead of once per cell per render.
const columnLayouts = computed<GridColumnLayout[]>(() => {
  const visibleColumns = columns.value
  const lastIndex = visibleColumns.length - 1
  const fixedColumnCount = computedFixedColumnCount.value
  const rowHeight = `${effectiveRowHeight.value}px`
  const firstColumnWithoutHeader = !rowHeaderVisible.value
  return visibleColumns.map((column, index) => {
    const orderedIndex = indexOfColumn(column)
    const cellStyle: Record<string, string | number> = {
      ...columnStyle(column, index),
      position: orderedIndex < fixedColumnCount ? 'sticky' : 'relative',
      boxSizing: 'border-box',
      height: rowHeight,
      minHeight: rowHeight,
      maxHeight: rowHeight,
      overflow: 'hidden',
      whiteSpace: 'nowrap',
    }
    return {
      column,
      orderedIndex,
      isLast: index === lastIndex,
      alignClass: `sapUiTableCell${column.hAlign || 'Begin'}`,
      cellStyle,
      navigatedCellStyle: { ...cellStyle, overflow: 'visible' },
      innerStyle: {
        position: 'absolute',
        inset: '0 0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: CELL_JUSTIFY_CONTENT[column.hAlign || 'Begin'] ?? '',
        boxSizing: 'border-box',
        minWidth: '0',
        minHeight: '0',
        width: '100%',
        height: 'var(--ui5-vue-table-cell-content-height)',
        maxHeight: 'var(--ui5-vue-table-cell-content-height)',
        overflow: 'hidden',
        contain: 'size',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
        padding: index === 0 && firstColumnWithoutHeader ? '0 0.5rem 0 1rem' : '0 0.5rem',
      },
    }
  })
})
function columnTooltipAsString(column: Ui5TableColumnDefinition) {
  return getTooltipAsString(column.tooltip ?? null) || undefined
}
const customStyleClasses = ref<string[]>([])
const rootClasses = computed(() => [
  'sapUiTable',
  ...customStyleClasses.value,
  groupMode.value && 'sapUiTableGroupMode',
  `sapUiTableSelMode${selectionMode.value}`,
  'sapUiTableCHdr',
  headerlessSelection.value && 'ui5-grid-table-headerless-selection',
  showSelectionHeaderOnly.value && 'ui5-grid-table-selection-header-only',
  implicitDensity.value && 'ui5-grid-table-implicit-density',
  showNoDataMessage.value && 'sapUiTableEmpty',
  rowModeValue.value && 'ui5-grid-table-explicit-row-mode',
  rowHeaderVisible.value && 'sapUiTableRowSelectors',
  rowHighlights.value && 'sapUiTableRowHighlights',
  rowNavigationIndicators.value && 'sapUiTableRowNavIndicator',
  verticalScrollbarRequired.value && 'sapUiTableVScr',
  horizontalContentOverflow.value && 'ui5-grid-table-horizontal-overflow',
  hasRowActions.value && 'sapUiTableRAct',
  hasRowActions.value && rowActionCountValue.value === 1 && 'sapUiTableRActS',
  hasRowActions.value && rowActionCountValue.value === 2 && 'sapUiTableRActM',
  hasRowActions.value && rowActionCountValue.value > 2 && 'sapUiTableRActL',
  showOverlayValue.value && 'sapUiTableOverlay',
  resizingColumn.value && 'sapUiTableResizing',
  interactiveResizerDragging.value && 'ui5-grid-table-resizer-active',
  localProps.alternateRowColors && 'sapUiTableAlternateRowColors',
  localProps.editable && 'sapUiTableEditable',
])
const effectiveRowHeight = computed(() => {
  const rowContentHeight = rowModeValue.value?.rowContentHeight
  if (rowContentHeight && rowContentHeight > 0)
    return rowContentHeight + TABLE_ROW_HORIZONTAL_FRAME_SIZE
  return localProps.rowHeight && localProps.rowHeight > 0 ? localProps.rowHeight : GRID_ROW_HEIGHT_BY_DENSITY[tableDensity.value]
})
const effectiveHeaderRowHeight = computed(() => localProps.columnHeaderHeight && localProps.columnHeaderHeight > 0
  ? localProps.columnHeaderHeight
  : effectiveRowHeight.value)
const effectiveHeaderAreaHeight = computed(() => {
  if (!localProps.columnHeaderVisible)
    return showSelectionHeaderOnly.value ? effectiveRowHeight.value : 0
  const minimumHeight = effectiveHeaderRowHeight.value * (headerRowCount.value + extraHeaderRowCount.value) + 1
  if (localProps.columnHeaderHeight && localProps.columnHeaderHeight > 0)
    return minimumHeight
  return Math.max(minimumHeight, measuredHeaderAreaHeight.value)
})
const visibleViewportRowCount = visibleRowCount
const interactiveMaxRowCount = computed(() => {
  const rowMode = rowModeValue.value
  if (!interactiveRowMode.value)
    return 0
  const configuredMax = rowMode?.type === 'Interactive' ? Math.trunc(rowMode.maxRowCount ?? -1) : -1
  return configuredMax >= 0
    ? Math.max(configuredMax, interactiveMinRowCount.value)
    : Math.max(interactiveMinRowCount.value, interactiveViewportMaxRowCount.value || Math.floor((typeof window === 'undefined' ? 0 : window.innerHeight) / Math.max(1, effectiveRowHeight.value)))
})
const rowModeTableHeight = computed(() => {
  const mode = rowModeValue.value?.type ?? visibleRowCountModeValue.value
  if (mode === 'Fixed' || mode === 'Interactive')
    return 'auto'

  const { min } = autoRowCountBounds()
  return !autoRowModeMeasured || visibleRowCount.value === 0 || visibleRowCount.value === min ? 'auto' : '0px'
})
const rootStyle = computed(() => ({
  ...(localProps.width ? { width: localProps.width } : {}),
  'height': rowModeTableHeight.value,
  '--ui5-vue-table-visible-rows': visibleRowCount.value,
  '--ui5-vue-table-row-height': `${effectiveRowHeight.value}px`,
  '--ui5-vue-table-cell-content-height': `${Math.max(effectiveRowHeight.value - (tableDensity.value === 'cozy' && !rowModeValue.value && !localProps.rowHeight ? 5 : 2), 0)}px`,
  '--ui5-vue-table-header-height': `${effectiveHeaderRowHeight.value}px`,
  '--ui5-vue-table-header-area-height': `${effectiveHeaderAreaHeight.value}px`,
  '--ui5-vue-table-header-content-height': `${localProps.columnHeaderVisible
    ? (localProps.columnHeaderHeight ? 0 : measuredHeaderAreaHeight.value) || effectiveHeaderAreaHeight.value - 1
    : effectiveHeaderAreaHeight.value}px`,
  '--ui5-vue-table-header-row-count': Math.max(headerRowCount.value, 1),
  '--ui5-vue-table-fixed-top-height': `${standardizedRowCounts.value.fixedTop * effectiveRowHeight.value}px`,
  '--ui5-vue-table-fixed-bottom-height': `${standardizedRowCounts.value.fixedBottom * effectiveRowHeight.value}px`,
  '--ui5-vue-table-selector-width': `${selectorWidth.value}px`,
  '--ui5-vue-table-horizontal-scrollbar-height': `${horizontalScrollbarHeight.value}px`,
  '--ui5-vue-table-viewport-height': `${visibleViewportRowCount.value * effectiveRowHeight.value + effectiveHeaderAreaHeight.value + 1 + horizontalScrollbarHeight.value}px`,
}))

function valueFor(row: DataRow, property: string) {
  return getPathValue(row, property)
}
function aggregationCellText(row: DataRow, path: string) {
  const value = valueFor(row, path)
  const unitPath = aggregationView.value?.view.measures.get(path)
  const unit = unitPath ? valueFor(row, unitPath) : undefined
  return value == null ? '' : unit == null || unit === '' ? String(value) : `${String(value)} ${String(unit)}`
}
function contextForIndex(index: number): Ui5ModelBindingContext | undefined {
  if (index < 0)
    return undefined
  const sourceIndex = displayRows.value[index]?.sourceIndex ?? index
  if (sourceIndex < 0)
    return undefined
  const binding = bindingValue.value
  if (binding?.getContextByIndex)
    return binding.getContextByIndex(sourceIndex) ?? undefined
  if (binding?.getContexts)
    return binding.getContexts(sourceIndex, 1, 0, true)[0] ?? undefined
  const boundContext = binding?.contexts?.value[sourceIndex] ?? localProps.bindingContexts?.[sourceIndex]
  if (boundContext)
    return boundContext
  // The model lookup is only needed when no binding supplies the context.
  const { model: sourceModel, path: collectionPath } = getRowsModelInfo()
  const model = sourceModel as { getContext?: (path: string) => Ui5ModelBindingContext | undefined } | undefined
  return model?.getContext?.(`${collectionPath}/${sourceIndex}`)
    ?? (externalBindingOwnsRows.value || sourceIndex >= items.value.length ? undefined : new ODataContext(`${collectionPath}/${sourceIndex}`, items.value[sourceIndex] ?? {}))
}
function requestContextForIndex(index: number): void {
  if (index < 0 || contextForIndex(index))
    return
  const sourceIndex = displayRows.value[index]?.sourceIndex ?? index
  if (sourceIndex < 0)
    return
  const requestContexts = bindingValue.value?.requestContexts
  if (requestContexts)
    void requestContexts.call(bindingValue.value, sourceIndex, 1).catch(() => undefined)
}
function getCellPropertyBinding(bindingContext: Ui5ModelBindingContext | undefined, path: string): ODataPropertyBinding {
  if (!(bindingContext instanceof ODataContext))
    throw new TypeError('An OData property binding requires an OData row binding context.')
  const model = bindingContext.getModel()
  if (!model)
    throw new TypeError('The OData row binding context is not attached to a model.')
  const normalizedPath = path.replace(/^\/+/, '')
  if (!normalizedPath)
    throw new TypeError('An OData cell property path must not be empty.')
  let contextId = contextBindingIds.get(bindingContext)
  if (contextId === undefined) {
    contextId = ++nextContextBindingId
    contextBindingIds.set(bindingContext, contextId)
  }
  const key = `${contextId}:${normalizedPath}`
  const cached = cellPropertyBindings.get(key)
  if (cached) {
    cellPropertyBindings.delete(key)
    cellPropertyBindings.set(key, cached)
    return cached
  }
  const propertyBinding = model.bindProperty(normalizedPath, bindingContext)
  cellPropertyBindings.set(key, propertyBinding)
  while (cellPropertyBindings.size > 512) {
    const oldestKey = cellPropertyBindings.keys().next().value as string | undefined
    if (oldestKey === undefined)
      break
    const oldest = cellPropertyBindings.get(oldestKey)
    if (oldest?.pending.value || oldest?.loading.value) {
      cellPropertyBindings.delete(oldestKey)
      cellPropertyBindings.set(oldestKey, oldest)
      if ([...cellPropertyBindings.values()].every(binding => binding.pending.value || binding.loading.value))
        break
      continue
    }
    cellPropertyBindings.delete(oldestKey)
    oldest?.destroy()
  }
  return propertyBinding
}
function cellContent(column: Ui5TableColumnDefinition, row: DataRow, index: number) {
  const template = column.template
  const templatePath = typeof template === 'string' ? template : column.property
  const bindingContext = contextForIndex(index)
  const context: Ui5TableCellContext = {
    row,
    index,
    value: valueFor(row, templatePath),
    bindingContext,
    ...(bindingContext instanceof ODataContext ? { getPropertyBinding: (path: string) => getCellPropertyBinding(bindingContext, path) } : {}),
  }
  if (typeof template === 'function')
    return template(context)
  if (column.cell && externalBindingOwnsRows.value && !context.bindingContext)
    return undefined
  if (column.cell)
    return column.cell(context)
  if (slots.cell) {
    const replacement = ui5SlotChildren(slots.cell({ ...context, column }))
    if (replacement.length)
      return replacement
  }
  // sap.ui.table Basic renders its sap.m.Text column template with wrapping=false.
  // Match TextRenderer's no-wrap and max-width classes so long values stay in the
  // fixed-height row and are ellipsized by the SAP Horizon styles.
  return h('span', {
    class: 'sapMText sapMTextNoWrap sapMTextMaxWidth sapUiSelectable ui5-grid-table-default-cell-text',
    dir: 'auto',
    // sap.ui.table's Basic sample uses <sap.m.Text wrapping="false" />.
    // Keep the renderer contract on the element itself so long values never
    // contribute extra intrinsic height to the native table row.
    style: {
      display: 'block',
      boxSizing: 'border-box',
      minWidth: '0',
      width: '100%',
      maxWidth: '100%',
      height: '1rem',
      maxHeight: '1rem',
      lineHeight: '1rem',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      // Keep the Basic sample's wrapping=false contract even if global utility
      // styles set wrapping on sap.m.Text descendants.
      whiteSpace: 'nowrap',
      overflowWrap: 'normal',
      wordBreak: 'normal',
      wordWrap: 'normal',
    },
  }, String(valueFor(row, templatePath) ?? ''))
}
function creationCellContent(column: Ui5TableColumnDefinition) {
  return column.creationCell?.({ row: {}, index: -1, value: undefined, bindingContext: undefined })
}
function cellControlKey(slotIndex: number, column: Ui5TableColumnDefinition) {
  return `${slotIndex}:${indexOfColumn(column)}`
}
function setCellControl(slotIndex: number, column: Ui5TableColumnDefinition, instance: unknown | null) {
  const key = cellControlKey(slotIndex, column)
  if (instance === null) {
    cellControlInstances.delete(key)
    return
  }
  cellControlInstances.set(key, instance)
}
function getCellControlInstance(slotIndex: number, column: Ui5TableColumnDefinition) {
  return cellControlInstances.get(cellControlKey(slotIndex, column)) ?? null
}
function emitSelection(rowIndex: number, selectAll: boolean, userInteraction: boolean, leadIndex = rowIndex) {
  // Selection Sets are replaced (never mutated) on every change, so the current Set can be kept
  // as the last-emitted snapshot without copying it.
  const currentSelection = selectedIndexSet.value
  const nextLeadIndex = currentSelection.has(leadIndex) || (selectAll && leadIndex === 0) ? leadIndex : -1
  let selectionChanged = currentSelection.size !== lastEmittedSelection.size
  if (!selectionChanged) {
    for (const index of currentSelection) {
      if (!lastEmittedSelection.has(index)) {
        selectionChanged = true
        break
      }
    }
  }
  if (!selectionChanged && nextLeadIndex === lastEmittedLeadIndex)
    return

  selectedLeadIndex.value = nextLeadIndex
  const changedIndices: number[] = []
  for (const index of lastEmittedSelection) {
    if (!currentSelection.has(index))
      changedIndices.push(index)
  }
  for (const index of currentSelection) {
    if (!lastEmittedSelection.has(index))
      changedIndices.push(index)
  }
  changedIndices.sort((first, second) => first - second)
  lastEmittedSelection = currentSelection
  lastEmittedLeadIndex = nextLeadIndex
  const indices = selectedIndices.value
  const selectedRows = indices
    .map(index => displayRows.value[index])
    .filter((entry): entry is DisplayRow => Boolean(entry && !entry.groupHeader && !entry.summary))
    .map(entry => entry.row)
  emit('selectionChange', selectedRows, indices)
  if (!hasSelectionPlugin()) {
    requestContextForIndex(rowIndex)
    selectedIndexPropertyValue.value = selectedLeadIndex.value
    emitTableEvent('rowSelectionChange', { rowIndex, rowContext: contextForIndex(rowIndex) ?? null, rowIndices: changedIndices, selectAll, userInteraction })
    emit('update:selectedIndex', selectedIndexPropertyValue.value)
  }
}
function setSelected(index: number, selected: boolean, userInteraction = false) {
  const entry = displayRows.value[index]
  if (!entry || entry.groupHeader || entry.summary || selectionMode.value === 'None')
    return
  const previousLeadIndex = selectedLeadIndex.value
  const next = new Set(selectedKeys.value)
  if (selectionMode.value === 'Single')
    next.clear()
  if (selected)
    next.add(index)
  else next.delete(index)
  selectedKeys.value = next
  const leadIndex = selected ? index : previousLeadIndex === index ? -1 : previousLeadIndex
  emitSelection(index, false, userInteraction, leadIndex)
}
function notifyPluginSelectionChange(rowIndex = -1, selectAll = false, userInteraction = true, leadIndex = rowIndex) {
  refreshPluginSelection()
  const indices = selectedIndices.value
  const nextLeadIndex = indices.includes(leadIndex) ? leadIndex : indices.at(-1) ?? -1
  emitSelection(rowIndex, selectAll, userInteraction, nextLeadIndex)
}
function updatePluginSelection(index: number, result: unknown) {
  const notify = () => notifyPluginSelectionChange(index, false, true, index)
  if (result && typeof result === 'object' && 'then' in result && typeof result.then === 'function')
    void Promise.resolve(result).then(notify)
  else
    notify()
}
function toggleRow(index: number, range = false) {
  const plugin = getSelectionPlugin()
  if (plugin) {
    if (!runtimePluginActive(plugin))
      return
    const entry = displayRows.value[index]
    if (!entry || entry.groupHeader || entry.summary || !plugin.setSelected)
      return
    const row = selectionPluginRow(entry)
    const selected = plugin.isSelected?.(row) ?? selectedIndexSet.value.has(index)
    const result = range
      ? plugin.setSelected(row, true, { range: true })
      : plugin.setSelected(row, !selected)
    updatePluginSelection(index, result)
    return
  }
  setSelected(index, !selectedIndexSet.value.has(index), true)
}
function toggleGroup(index: number, expand?: boolean) {
  const group = displayRows.value[index]
  if (!group?.groupHeader)
    return
  const shouldExpand = expand ?? !group.groupExpanded
  if (shouldExpand === group.groupExpanded)
    return

  if (!group.groupKey) {
    const context = contextForIndex(index)
    const updateExpansion = shouldExpand ? context?.expand : context?.collapse
    if (externalBindingOwnsRows.value && bindingValue.value?.getAggregation?.() && updateExpansion) {
      const result = updateExpansion.call(context)
      if (result && typeof (result as { then?: unknown }).then === 'function')
        void Promise.resolve(result).catch(() => {})
    }
    return
  }

  const selectedSources = selectedIndices.value
    .map(selectedIndex => displayRows.value[selectedIndex])
    .filter((entry): entry is DisplayRow => Boolean(entry && !entry.groupHeader))
    .map(entry => entry.sourceIndex)
  const previousLeadSourceIndex = displayRows.value[selectedLeadIndex.value]?.sourceIndex
  const groupSourceIndices: number[] = []
  for (let rowIndex = index + 1; rowIndex < displayRows.value.length && !displayRows.value[rowIndex]!.groupHeader; rowIndex++)
    groupSourceIndices.push(displayRows.value[rowIndex]!.sourceIndex)
  let nextSelectedSources = selectedSources
  let leadSourceIndex: number | undefined = previousLeadSourceIndex
  if (shouldExpand) {
    const hiddenSelection = collapsedGroupSelections.get(group.groupKey)
    if (hiddenSelection) {
      nextSelectedSources = [...new Set([...selectedSources, ...hiddenSelection.sourceIndices])]
      leadSourceIndex ??= hiddenSelection.leadSourceIndex
      collapsedGroupSelections.delete(group.groupKey)
    }
  }
  else {
    const hiddenSourceSet = new Set(groupSourceIndices)
    const hiddenSelected = selectedSources.filter(sourceIndex => hiddenSourceSet.has(sourceIndex))
    if (hiddenSelected.length || (previousLeadSourceIndex != null && hiddenSourceSet.has(previousLeadSourceIndex))) {
      collapsedGroupSelections.set(group.groupKey, {
        sourceIndices: hiddenSelected,
        leadSourceIndex: previousLeadSourceIndex != null && hiddenSourceSet.has(previousLeadSourceIndex) ? previousLeadSourceIndex : undefined,
      })
    }
    nextSelectedSources = selectedSources.filter(sourceIndex => !hiddenSourceSet.has(sourceIndex))
    if (previousLeadSourceIndex != null && hiddenSourceSet.has(previousLeadSourceIndex))
      leadSourceIndex = undefined
  }
  const nextCollapsed = new Set(collapsedGroupKeys.value)
  if (shouldExpand)
    nextCollapsed.delete(group.groupKey)
  else nextCollapsed.add(group.groupKey)
  collapsedGroupKeys.value = nextCollapsed

  const nextIndexBySource = new Map(displayRows.value.flatMap((entry, rowIndex) => entry.groupHeader ? [] : [[entry.sourceIndex, rowIndex] as const]))
  selectedKeys.value = new Set(nextSelectedSources.flatMap((sourceIndex) => {
    const rowIndex = nextIndexBySource.get(sourceIndex)
    return rowIndex == null ? [] : [rowIndex]
  }))
  const leadIndex = leadSourceIndex == null ? -1 : nextIndexBySource.get(leadSourceIndex) ?? -1
  emitSelection(index, false, true, leadIndex)
}
function beginKeyboardRangeSelection(index: number) {
  if (selectionMode.value !== 'MultiToggle')
    return
  const entry = displayRows.value[index]
  if (!entry || entry.groupHeader || entry.summary)
    return
  const plugin = getSelectionPlugin()
  const anchorSelected = plugin?.isSelected?.(selectionPluginRow(entry)) ?? selectedKeys.value.has(index)
  keyboardRangeSelection = {
    anchorIndex: index,
    anchorSelected,
    selectedIndices: new Set(selectedKeys.value),
  }
}
function applyKeyboardRangeSelection(index: number) {
  const range = keyboardRangeSelection
  if (!range || !displayRows.value[index])
    return

  const start = Math.min(range.anchorIndex, index)
  const end = Math.max(range.anchorIndex, index)
  const plugin = getSelectionPlugin()
  if (plugin?.setSelected) {
    if (!runtimePluginActive(plugin))
      return
    for (let rowIndex = start; rowIndex <= end; rowIndex++) {
      const entry = displayRows.value[rowIndex]
      if (!entry || entry.groupHeader || entry.summary)
        continue
      const row = selectionPluginRow(entry)
      const selected = plugin.isSelected?.(row) ?? selectedIndexSet.value.has(rowIndex)
      if (selected !== range.anchorSelected)
        updatePluginSelection(rowIndex, plugin.setSelected(row, range.anchorSelected))
    }
    return
  }

  const next = new Set(range.selectedIndices)
  for (let rowIndex = start; rowIndex <= end; rowIndex++) {
    const entry = displayRows.value[rowIndex]
    if (!entry || entry.groupHeader || entry.summary)
      continue
    if (range.anchorSelected)
      next.add(rowIndex)
    else next.delete(rowIndex)
  }
  selectedKeys.value = next

  const previousLeadIndex = selectedLeadIndex.value
  const leadIndex = range.anchorSelected
    ? index
    : previousLeadIndex >= start && previousLeadIndex <= end ? -1 : previousLeadIndex
  emitSelection(index, false, true, leadIndex)
}
function nextSelectableRowIndex(index: number, direction: -1 | 1) {
  for (let rowIndex = index + direction; rowIndex >= 0 && rowIndex < displayRows.value.length; rowIndex += direction) {
    const entry = displayRows.value[rowIndex]
    if (entry && !entry.empty && !entry.groupHeader && !entry.summary)
      return rowIndex
  }
  return index
}
async function focusRowSelector(index: number) {
  if (!visibleRows.value.some(entry => entry.index === index)) {
    scrollRowsTo(Math.max(0, index - standardizedRowCounts.value.fixedTop))
    await nextTick()
  }
  rootElement.value?.querySelector<HTMLElement>(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`)?.focus()
}
async function focusDataCell(rowIndex: number, columnIndex: number) {
  if (!visibleRows.value.some(entry => entry.index === rowIndex)) {
    scrollRowsTo(Math.max(0, rowIndex - standardizedRowCounts.value.fixedTop))
    await nextTick()
  }
  const selector = `.sapUiTableDataCell[data-ui5-row-index="${rowIndex}"][data-ui5-column-index="${columnIndex}"]`
  const cells = Array.from(rootElement.value?.querySelectorAll<HTMLElement>(selector) ?? [])
  const renderedCells = cells.filter((cell) => {
    const style = getComputedStyle(cell)
    const rect = cell.getBoundingClientRect()
    return cell.getClientRects().length > 0 && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
  })
  const targetCell = renderedCells.find((cell) => {
    const rect = cell.getBoundingClientRect()
    const topmostElement = cell.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    return !topmostElement || cell === topmostElement || cell.contains(topmostElement)
  }) ?? renderedCells[0] ?? cells[0]
  targetCell?.focus()
}
function interactiveElementsInCell(cell: HTMLElement) {
  return Array.from(cell.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), object, a[href], area[href], [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'))
    .filter((element) => {
      if (element.tabIndex < 0 || element.matches(':disabled'))
        return false

      let current: HTMLElement | null = element
      while (current) {
        const style = getComputedStyle(current)
        if (current.hidden || current.getAttribute('aria-hidden') === 'true' || style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse')
          return false
        if (current === cell)
          break
        current = current.parentElement
      }

      return true
    })
}
function focusFirstInteractiveElement(cell: HTMLElement) {
  const firstInteractiveElement = interactiveElementsInCell(cell)[0]
  if (!firstInteractiveElement)
    return false
  focusKeyboardInteractiveElement(firstInteractiveElement)
  return true
}
function focusKeyboardInteractiveElement(element: HTMLElement) {
  element.focus()
  if (element instanceof HTMLInputElement)
    element.select()
}
async function focusActionModeRow(rowIndex: number, columnIndex: number, rowActionIndex?: number) {
  if (rowActionIndex != null) {
    const cell = await focusRowActionCell(rowIndex)
    if (cell) {
      const actions = interactiveElementsInCell(cell)
      const action = actions[rowActionIndex]
        ?? actions[0]
        ?? cell.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
      if (action) {
        tableActionModeActive = true
        focusKeyboardInteractiveElement(action)
      }
      else {
        tableActionModeActive = false
        cell.focus()
      }
    }
    return
  }

  await focusDataCell(rowIndex, columnIndex)
  const cell = rootElement.value?.querySelector<HTMLElement>(`.sapUiTableDataCell[data-ui5-row-index="${rowIndex}"][data-ui5-column-index="${columnIndex}"]`)
  if (cell) {
    tableActionModeActive = focusFirstInteractiveElement(cell)
    if (!tableActionModeActive)
      cell.focus()
  }
}
async function focusRowActionCell(rowIndex: number): Promise<HTMLElement | undefined> {
  if (!visibleRows.value.some(entry => entry.index === rowIndex)) {
    scrollRowsTo(Math.max(0, rowIndex - standardizedRowCounts.value.fixedTop))
    await nextTick()
  }
  const cell = rootElement.value?.querySelector<HTMLElement>(`.sapUiTableRowActionCell[data-ui5-row-index="${rowIndex}"]`)
  cell?.focus()
  return cell ?? undefined
}
function focusHeaderCell(columnIndex: number, headerRowIndex?: number) {
  const rowSelector = headerRowIndex == null ? '' : `[data-ui5-header-row-index="${headerRowIndex}"]`
  const selector = `.sapUiTableHeaderDataCell${rowSelector}[data-ui5-column-index="${columnIndex}"]`
  const cells = Array.from(rootElement.value?.querySelectorAll<HTMLElement>(selector) ?? [])
  const targetCell = cells.find((cell) => {
    const style = getComputedStyle(cell)
    return cell.getClientRects().length > 0 && style.display !== 'none' && style.visibility !== 'hidden'
  }) ?? cells[0]
  targetCell?.focus()
}
const lastFocusedHeaderCell = shallowRef<HTMLElement>()
const lastFocusedDataCell = shallowRef<{ rowIndex: number, columnIndex: number }>()
let skipCtrlAfterFocusRestore = false
function focusLastDataCell() {
  const noData = rootElement.value?.querySelector<HTMLElement>('.sapUiTableCtrlEmpty')
  if (noData) {
    noData.focus()
    return
  }
  const firstRow = displayRows.value.find(entry => !entry.empty && !entry.groupHeader && !entry.summary)
  if (!firstRow || columns.value.length === 0) {
    rootElement.value?.querySelector<HTMLElement>('.sapUiTableOuterAfter')?.focus()
    return
  }
  const saved = lastFocusedDataCell.value
  const savedRow = saved && displayRows.value.find(entry => entry.index === saved.rowIndex && !entry.empty && !entry.groupHeader && !entry.summary)
  const rowIndex = savedRow?.index ?? firstRow.index
  const columnIndex = saved && saved.columnIndex >= 0 && saved.columnIndex < columns.value.length ? saved.columnIndex : 0
  void focusDataCell(rowIndex, columnIndex)
}
function focusHeaderColumn(columnIndex: number, headerRowIndex: number) {
  const header = headerRows.value[headerRowIndex]?.cells.find(({ columnIndex: start, span }) => columnIndex >= start && columnIndex < start + span)
  if (header)
    focusHeaderCell(header.columnIndex, headerRowIndex)
}
function rowIndexFromKeyboardTarget(target: EventTarget | null) {
  if (!(target instanceof Element))
    return undefined
  const value = target.closest<HTMLElement>('[data-ui5-row-index]')?.dataset.ui5RowIndex
  if (value == null)
    return undefined
  const index = Number(value)
  return Number.isInteger(index) && index >= 0 ? index : undefined
}
const focusedTableItemKey = ref<string>()
function tableItemKey(kind: 'header' | 'row' | 'selectAll', rowIndex = 0, columnIndex = 0) {
  return kind === 'selectAll' ? 'selectAll' : `${kind}:${rowIndex}:${columnIndex}`
}
// Resolved once per change instead of once per header cell and row on every render.
const initialTableItemKey = computed(() => {
  if (showSelectionHeaderOnly.value && !selectionHeaderDisabled.value)
    return tableItemKey('selectAll')
  const initialHeader = headerRows.value[0]?.cells[0]
  if (initialHeader)
    return tableItemKey('header', 0, initialHeader.columnIndex)
  const initialRow = visibleRows.value.find(entry => !entry.empty && entry.index >= 0)
  return initialRow && rowHeaderVisible.value && (selectionMode.value !== 'None' || groupMode.value)
    ? tableItemKey('row', initialRow.index)
    : undefined
})
function tableItemTabIndex(key: string) {
  return (focusedTableItemKey.value ?? initialTableItemKey.value) === key ? 0 : -1
}
function actionModeTabStops() {
  const stops: HTMLElement[] = []
  const root = getTableRootElement()
  if (!root)
    return stops
  const selectAll = root.querySelector<HTMLElement>('.ui5-grid-table-select-all')
  if (selectAll)
    stops.push(selectAll)
  for (const headerCell of Array.from(root.querySelectorAll<HTMLElement>('.sapUiTableHeaderDataCell'))) {
    stops.push(...interactiveElementsInCell(headerCell))
  }

  for (const row of visibleRows.value) {
    if (row.empty || row.summary)
      continue
    const rowSelector = root.querySelector<HTMLElement>(`.sapUiTableRowSelectionCell[data-ui5-row-index="${row.index}"]`)
    if (rowSelector && (selectionMode.value !== 'None' || row.groupHeader))
      stops.push(rowSelector)

    const cells = Array.from(root.querySelectorAll<HTMLElement>(`.sapUiTableDataCell[data-ui5-row-index="${row.index}"], .sapUiTableRowActionCell[data-ui5-row-index="${row.index}"]`))
    for (const cell of cells) {
      const interactiveElements = interactiveElementsInCell(cell)
      if (interactiveElements.length)
        stops.push(...interactiveElements)
      else if (tableActionModeActive && cell === document.activeElement)
        stops.push(cell)
    }
  }

  return stops
}
function onActionModeTab(event: KeyboardEvent, target: HTMLElement) {
  event.preventDefault()
  const stops = actionModeTabStops()
  const direction = event.shiftKey ? -1 : 1
  const currentIndex = stops.findIndex(stop => stop === target || stop.contains(target))

  const { fixedTop, scrollable } = standardizedRowCounts.value
  const scrollableRows = visibleRows.value.filter(row => !row.empty && !row.summary && row.slotIndex >= fixedTop && row.slotIndex < fixedTop + scrollable)
  const firstScrollableRow = scrollableRows[0]
  const lastScrollableRow = scrollableRows.at(-1)
  const stopsInRow = (rowIndex: number) => stops.filter(stop => rowIndexFromKeyboardTarget(stop) === rowIndex)
  const isTarget = (stop: HTMLElement | undefined) => Boolean(stop && (stop === target || stop.contains(target)))

  if (!event.shiftKey && lastScrollableRow && firstVisibleRow.value < maxFirstVisibleRow.value && isTarget(stopsInRow(lastScrollableRow.index).at(-1))) {
    scrollRowsTo(firstVisibleRow.value + 1)
    void nextTick(() => {
      const { fixedTop: nextFixedTop, scrollable: nextScrollable } = standardizedRowCounts.value
      const nextLastRow = visibleRows.value.find(row => !row.empty && !row.summary && row.slotIndex === nextFixedTop + nextScrollable - 1)
      const nextFirstStop = nextLastRow ? actionModeTabStops().find(stop => rowIndexFromKeyboardTarget(stop) === nextLastRow.index) : undefined
      if (nextFirstStop)
        focusKeyboardInteractiveElement(nextFirstStop)
    })
    return
  }

  if (event.shiftKey && firstScrollableRow && firstVisibleRow.value > 0 && isTarget(stopsInRow(firstScrollableRow.index)[0])) {
    scrollRowsTo(firstVisibleRow.value - 1)
    void nextTick(() => {
      const { fixedTop: nextFixedTop } = standardizedRowCounts.value
      const nextFirstRow = visibleRows.value.find(row => !row.empty && !row.summary && row.slotIndex === nextFixedTop)
      const nextLastStop = nextFirstRow ? actionModeTabStops().filter(stop => rowIndexFromKeyboardTarget(stop) === nextFirstRow.index).at(-1) : undefined
      if (nextLastStop)
        focusKeyboardInteractiveElement(nextLastStop)
    })
    return
  }

  const next = stops[currentIndex + direction]
  if (next) {
    focusKeyboardInteractiveElement(next)
    return
  }

  tableActionModeActive = false
  target.closest<HTMLElement>('.sapUiTableCell')?.focus({ preventScroll: true })
}
function onTableFocusin(event: FocusEvent) {
  if (!(event.target instanceof HTMLElement))
    return
  const target = event.target
  const isInBusySection = Boolean(target.closest('.sapUiTableCnt'))
  if (blockedValue.value || (busyInteractionBlocked.value && isInBusySection)) {
    const busyIndicator = rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-busy')
    const focusTarget = blockedValue.value ? blockedLayerElement.value : busyIndicator
    if (target !== focusTarget)
      focusTarget?.focus({ preventScroll: true })
    return
  }
  if (target.classList.contains('sapUiTableCtrlAfter')) {
    if (skipCtrlAfterFocusRestore) {
      skipCtrlAfterFocusRestore = false
      tableActionModeActive = false
      return
    }
    const saved = lastFocusedDataCell.value
    if (saved)
      void focusDataCell(saved.rowIndex, saved.columnIndex)
    else
      focusLastDataCell()
    return
  }
  const cell = target.closest<HTMLElement>('.sapUiTableCell')
  if (!cell) {
    tableActionModeActive = false
    return
  }
  const rowIndex = rowIndexFromKeyboardTarget(cell)
  const columnIndex = Number(cell.dataset.ui5ColumnIndex)
  if (cell.classList.contains('sapUiTableHeaderDataCell') && Number.isInteger(columnIndex)) {
    focusedTableItemKey.value = tableItemKey('header', Number(cell.dataset.ui5HeaderRowIndex) || 0, columnIndex)
  }
  else if (cell.classList.contains('sapUiTableDataCell') && rowIndex != null && Number.isInteger(columnIndex)) {
    lastFocusedDataCell.value = { rowIndex, columnIndex }
  }
  else if (cell.classList.contains('sapUiTableRowSelectionCell') && rowIndex != null) {
    focusedTableItemKey.value = tableItemKey('row', rowIndex)
  }
  else if (target.closest('.ui5-grid-table-select-all')) {
    focusedTableItemKey.value = tableItemKey('selectAll')
  }
  const isInteractiveElement = target !== cell && interactiveElementsInCell(cell).some(element => element === target || element.contains(target))
  const isActionModeCell = cell.classList.contains('sapUiTableRowSelectionCell')
    || cell.classList.contains('sapUiTableRowSelectionHeaderCell')
    || Boolean(cell.closest('.sapUiTableGroupHeaderRow'))
  tableActionModeActive = isInteractiveElement || (tableActionModeActive && isActionModeCell)
}
function onTreeRowKeydown(event: KeyboardEvent, target: Element) {
  if (!treeRowState.value || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
    return false
  const cell = target.closest<HTMLElement>('.sapUiTableDataCell')
  if (!cell || cell !== target || cell.dataset.ui5ColumnIndex !== String(columnLayouts.value[0]?.orderedIndex))
    return false
  const rowIndex = rowIndexFromKeyboardTarget(cell)
  const entry = rowIndex === undefined ? undefined : displayRows.value[rowIndex]
  const tree = entry?.tree
  if (!entry || !tree)
    return false
  const openKey = localeIsRtl.value ? 'ArrowLeft' : 'ArrowRight'
  const closeKey = localeIsRtl.value ? 'ArrowRight' : 'ArrowLeft'
  if (event.key === openKey && tree.toggle) {
    if (!tree.expanded)
      tree.toggle(true)
    else if (displayRows.value[entry.index + 1]?.tree?.parentIndex === entry.index)
      void focusDataCell(entry.index + 1, Number(cell.dataset.ui5ColumnIndex))
  }
  else if (event.key === closeKey && (tree.expanded || tree.parentIndex !== undefined)) {
    if (tree.expanded)
      tree.toggle?.(false)
    else if (tree.parentIndex !== undefined)
      void focusDataCell(tree.parentIndex, Number(cell.dataset.ui5ColumnIndex))
  }
  else if (event.key === 'F4' && tree.toggle) {
    tree.toggle()
  }
  else {
    return false
  }
  event.preventDefault()
  return true
}

function onTableKeydown(event: KeyboardEvent) {
  if (!(event.target instanceof Element))
    return
  const target = event.target
  if (blockedValue.value && target === blockedLayerElement.value) {
    tableActionModeActive = false
    if (event.key === 'Tab')
      return
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && fieldGroupIdsValue.value.length)
    triggerValidateFieldGroup(fieldGroupIdsValue.value)
  if (target.closest('.sapUiTableOverlayArea') && event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault()
    rootElement.value?.querySelector<HTMLElement>(event.shiftKey ? '.sapUiTableOuterBefore' : '.sapUiTableOuterAfter')?.focus()
    return
  }
  if (onTreeRowKeydown(event, target) || onKeyboardRowsReorder(event, target))
    return
  const groupRow = target.closest<HTMLElement>('[data-ui5-group-row-index]')
  if (groupRow && ((event.key === 'ArrowLeft' && !event.altKey) || (event.key === 'ArrowUp' && event.altKey)) && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    const groupIndex = Number(groupRow.dataset.ui5GroupRowIndex)
    if (Number.isInteger(groupIndex)) {
      event.preventDefault()
      toggleGroup(groupIndex, false)
    }
    return
  }
  if (groupRow && event.key === 'ArrowDown' && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    const groupIndex = Number(groupRow.dataset.ui5GroupRowIndex)
    if (Number.isInteger(groupIndex)) {
      event.preventDefault()
      toggleGroup(groupIndex, true)
    }
    return
  }
  if (groupRow && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && (event.key === 'F4' || event.key === ' ' || event.key === 'Enter')) {
    const groupIndex = Number(groupRow.dataset.ui5GroupRowIndex)
    if (Number.isInteger(groupIndex)) {
      event.preventDefault()
      toggleGroup(groupIndex)
    }
    return
  }
  const rowIndex = rowIndexFromKeyboardTarget(target)
  const dataCell = target.closest<HTMLElement>('.sapUiTableDataCell')
  const rowActionCell = target.closest<HTMLElement>('.sapUiTableRowActionCell')
  const headerCell = target.closest<HTMLElement>('.sapUiTableHeaderDataCell')
  const selectionHeaderCell = target.closest<HTMLElement>('.sapUiTableRowSelectionHeaderCell')
  const rowActionHeaderCell = target.closest<HTMLElement>('.sapUiTableRowActionHeaderCell')
  const columnIndex = dataCell ? Number(dataCell.dataset.ui5ColumnIndex) : -1
  const headerColumnIndex = headerCell ? Number(headerCell.dataset.ui5ColumnIndex) : -1
  const isRowSelector = Boolean(target.closest('.sapUiTableRowSelectionCell'))
  const isTableCell = Boolean(target.closest('.sapUiTableDataCell, .sapUiTableRowActionCell, .sapUiTableRowSelectionCell'))
  const isInteractiveElement = Boolean(target.closest('input, textarea, select, button, a, [contenteditable="true"]'))
  const focusableCell = target.closest<HTMLElement>('.sapUiTableDataCell, .sapUiTableHeaderDataCell, .sapUiTableRowActionCell, .sapUiTableRowSelectionCell, .sapUiTableRowSelectionHeaderCell')

  if (event.key === 'Tab' && tableActionModeActive && !event.ctrlKey && !event.metaKey && !event.altKey) {
    onActionModeTab(event, target as HTMLElement)
    return
  }

  if (event.key === ' ' && dataCell && !isInteractiveElement && !event.ctrlKey && !event.metaKey && !event.altKey)
    event.preventDefault()

  if (headerCell && !isInteractiveElement && !tableActionModeActive && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault()
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const resizeDirection = direction * (localeIsRtl.value ? -1 : 1) as -1 | 1
    resizeHeaderColumnsByKeyboard(headerColumnIndex, Number(headerCell.dataset.ui5HeaderRowIndex), resizeDirection)
    return
  }

  if (event.key === 'F2' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && focusableCell) {
    event.preventDefault()
    if (target === focusableCell) {
      if (tableActionModeActive) {
        tableActionModeActive = false
      }
      else {
        tableActionModeActive = focusFirstInteractiveElement(focusableCell)
      }
    }
    else {
      tableActionModeActive = false
      focusableCell.focus()
    }
    return
  }

  if (event.key === 'F4' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && dataCell && !isInteractiveElement) {
    event.preventDefault()
    tableActionModeActive = focusFirstInteractiveElement(dataCell)
    return
  }

  if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && dataCell && !isInteractiveElement) {
    event.preventDefault()
    tableActionModeActive = focusFirstInteractiveElement(dataCell)
    return
  }

  if (event.key === 'Tab' && event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && target.closest('.sapUiTableCtrlEmpty')) {
    event.preventDefault()
    if (lastFocusedHeaderCell.value?.isConnected)
      lastFocusedHeaderCell.value.focus()
    else
      focusHeaderCell(0, headerRows.value.length - 1)
    return
  }
  if (event.key === 'Tab' && !tableActionModeActive && event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && dataCell) {
    event.preventDefault()
    if (headerRows.value.length > 0 && Number.isInteger(columnIndex))
      focusHeaderColumn(columnIndex, headerRows.value.length - 1)
    return
  }

  if (event.key === 'Tab' && !tableActionModeActive && event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && (isRowSelector || rowActionCell)) {
    event.preventDefault()
    const selectionHeader = rootElement.value?.querySelector<HTMLElement>('.sapUiTableRowSelectionHeaderCell')
    if (headerRows.value.length > 0 && rowHeaderVisible.value && selectionHeader)
      selectionHeader.focus()
    else if (headerRows.value.length > 0 && columns.value.length > 0)
      focusHeaderCell(columns.value.length - 1, headerRows.value.length - 1)
    else
      rootElement.value?.querySelector<HTMLElement>('.sapUiTableCtrlBefore')?.focus()
    return
  }

  if (event.key === 'Tab' && !tableActionModeActive && event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && (headerCell || selectionHeaderCell || rowActionHeaderCell)) {
    rootElement.value?.querySelector<HTMLElement>('.sapUiTableCtrlBefore')?.focus()
    return
  }

  if (event.key === 'Tab' && !tableActionModeActive && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && (dataCell || rowActionCell || isRowSelector)) {
    skipCtrlAfterFocusRestore = true
    rootElement.value?.querySelector<HTMLElement>('.sapUiTableCtrlAfter')?.focus()
    return
  }

  if (event.key === 'Tab' && !tableActionModeActive && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && (headerCell || selectionHeaderCell || rowActionHeaderCell)) {
    event.preventDefault()
    lastFocusedHeaderCell.value = headerCell ?? selectionHeaderCell ?? rowActionHeaderCell ?? undefined
    focusLastDataCell()
    return
  }

  if (tableActionModeActive && (event.key === 'ArrowUp' || event.key === 'ArrowDown') && !event.altKey && !event.defaultPrevented && (dataCell || rowActionCell) && rowIndex != null) {
    const isTextInput = Boolean(target.closest('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]'))
    if (isTextInput && !event.ctrlKey && !event.metaKey)
      return

    event.preventDefault()
    const targetRowIndex = rowIndex + (event.key === 'ArrowDown' ? 1 : -1)
    if (targetRowIndex < 0 || targetRowIndex >= displayRows.value.length) {
      tableActionModeActive = false
      ;(dataCell ?? rowActionCell)?.focus()
    }
    else {
      const actionIndex = rowActionCell
        ? interactiveElementsInCell(rowActionCell).findIndex(element => element === target || element.contains(target))
        : undefined
      void focusActionModeRow(targetRowIndex, columnIndex, actionIndex == null || actionIndex < 0 ? undefined : actionIndex)
    }
    return
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && (isTableCell || selectionHeaderCell) && (event.shiftKey || !target.closest('input, textarea, [contenteditable="true"]'))) {
    event.preventDefault()
    const selectionPlugin = getSelectionPlugin()
    if (selectionPlugin) {
      if (runtimePluginActive(selectionPlugin)) {
        const rowIndex = selectableRowIndices.value[0] ?? -1
        updatePluginSelection(rowIndex, selectionPlugin.onKeyboardShortcut?.(event.shiftKey ? 'clear' : 'toggle'))
      }
    }
    else if (event.shiftKey) {
      clearSelectionState()
    }
    else {
      toggleAllRows()
    }
    return
  }

  if (event.key === 'Shift' && rowIndex != null && isTableCell) {
    beginKeyboardRangeSelection(rowIndex)
    return
  }

  if ((event.key === 'PageUp' || event.key === 'PageDown') && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    event.preventDefault()
    const movingDown = event.key === 'PageDown'
    const selectAllCell = target.closest<HTMLElement>('.ui5-grid-table-select-all')
    const rowActionCell = target.closest('.sapUiTableRowActionCell')
    if (selectAllCell) {
      if (movingDown)
        focusHeaderCell(0, 0)
      return
    }
    if (rowActionCell && rowIndex != null) {
      if (!movingDown && columns.value.length > 0)
        void focusDataCell(rowIndex, columns.value.length - 1)
      return
    }
    if (isRowSelector && rowIndex != null) {
      if (movingDown && columns.value.length > 0)
        void focusDataCell(rowIndex, 0)
      return
    }

    const sourceColumnIndex = headerCell ? headerColumnIndex : dataCell ? columnIndex : -1
    if (sourceColumnIndex < 0 || !Number.isInteger(sourceColumnIndex))
      return
    const rowHeaderOffset = rowHeaderVisible.value ? 1 : 0
    if (!movingDown && sourceColumnIndex === 0 && rowIndex != null && rowHeaderVisible.value) {
      void focusRowSelector(rowIndex)
      return
    }
    if (!movingDown && sourceColumnIndex === 0 && headerCell && rowHeaderVisible.value) {
      rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-select-all')?.focus()
      return
    }

    const targetColumnIndex = movingDown
      ? Math.min(columns.value.length - 1, sourceColumnIndex + 5)
      : sourceColumnIndex - rowHeaderOffset < 5 ? 0 : Math.max(0, sourceColumnIndex - 5)
    if (movingDown && targetColumnIndex === sourceColumnIndex && rowIndex != null && hasRowActions.value) {
      void focusRowActionCell(rowIndex)
      return
    }
    if (targetColumnIndex === sourceColumnIndex)
      return

    if (headerCell) {
      const currentHeaderRowIndex = Number(headerCell.dataset.ui5HeaderRowIndex)
      const targetHeader = headerRows.value[currentHeaderRowIndex]?.cells.find(({ columnIndex: start, span }) => targetColumnIndex >= start && targetColumnIndex < start + span)
      if (targetHeader)
        focusHeaderCell(targetHeader.columnIndex, currentHeaderRowIndex)
    }
    else if (rowIndex != null) {
      void focusDataCell(rowIndex, targetColumnIndex)
    }
    return
  }

  if ((event.key === 'PageUp' || event.key === 'PageDown') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !isInteractiveElement) {
    event.preventDefault()
    const movingDown = event.key === 'PageDown'
    if (headerCell && Number.isInteger(headerColumnIndex)) {
      if (movingDown) {
        const currentHeaderRowIndex = Number(headerCell.dataset.ui5HeaderRowIndex)
        const targetHeaderRowIndex = currentHeaderRowIndex + 1
        if (targetHeaderRowIndex < headerRows.value.length) {
          const targetHeader = headerRows.value[targetHeaderRowIndex].cells.find(({ columnIndex: start, span }) => headerColumnIndex >= start && headerColumnIndex < start + span)
          if (targetHeader)
            focusHeaderCell(targetHeader.columnIndex, targetHeaderRowIndex)
        }
        else if (targetHeaderRowIndex === headerRows.value.length) {
          const firstRow = visibleRows.value[0]?.index ?? displayRows.value[0]?.index
          if (firstRow != null)
            void focusDataCell(firstRow, headerColumnIndex)
        }
      }
      return
    }

    if ((dataCell || isRowSelector || rowActionCell) && rowIndex != null) {
      const renderedRows = visibleRows.value.filter(entry => !entry.empty && entry.index >= 0)
      const currentPosition = renderedRows.findIndex(entry => entry.index === rowIndex)
      if (currentPosition < 0)
        return

      const focusPageTarget = (entry: DisplayRow | undefined) => {
        if (!entry)
          return
        if (rowActionCell)
          void focusRowActionCell(entry.index)
        else if (dataCell && Number.isInteger(columnIndex))
          void focusDataCell(entry.index, columnIndex)
        else void focusRowSelector(entry.index)
      }

      const { fixedTop, fixedBottom, scrollable } = standardizedRowCounts.value
      const firstScrollablePosition = Math.min(fixedTop, renderedRows.length - 1)
      const lastScrollablePosition = Math.max(firstScrollablePosition, Math.min(renderedRows.length - fixedBottom - 1, fixedTop + scrollable - 1))
      const pageSize = Math.max(1, scrollable)

      if (movingDown) {
        if (currentPosition < firstScrollablePosition) {
          focusPageTarget(renderedRows[firstScrollablePosition])
          return
        }
        if (currentPosition < lastScrollablePosition) {
          focusPageTarget(renderedRows[lastScrollablePosition])
          return
        }
        if (currentPosition === lastScrollablePosition && firstVisibleRow.value < maxFirstVisibleRow.value) {
          scrollRowsTo(firstVisibleRow.value + pageSize)
          void nextTick().then(() => {
            const rowsAfterScroll = visibleRows.value.filter(entry => !entry.empty && entry.index >= 0)
            const targetPosition = Math.min(fixedTop + scrollable - 1, rowsAfterScroll.length - fixedBottom - 1)
            focusPageTarget(rowsAfterScroll[targetPosition])
          })
          return
        }
        if (currentPosition < renderedRows.length - 1) {
          focusPageTarget(renderedRows.at(-1))
        }
        return
      }

      if (currentPosition > lastScrollablePosition || currentPosition > firstScrollablePosition) {
        focusPageTarget(renderedRows[firstScrollablePosition])
        return
      }
      if (firstVisibleRow.value > 0) {
        scrollRowsTo(Math.max(0, firstVisibleRow.value - pageSize))
        void nextTick().then(() => {
          focusPageTarget(visibleRows.value.filter(entry => !entry.empty && entry.index >= 0)[firstScrollablePosition])
        })
        return
      }
      if (firstScrollablePosition > 0) {
        focusPageTarget(renderedRows[firstScrollablePosition - 1])
        return
      }
      if (dataCell && Number.isInteger(columnIndex) && headerRows.value.length > 0) {
        const targetHeader = headerRows.value.at(-1)?.cells.find(({ columnIndex: start, span }) => columnIndex >= start && columnIndex < start + span)
        if (targetHeader)
          focusHeaderCell(targetHeader.columnIndex, headerRows.value.length - 1)
      }
      return
    }
    return
  }

  if (event.key === 'ArrowDown' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && target.closest('.ui5-grid-table-select-all')) {
    const firstVisibleRow = visibleRows.value.find(entry => !entry.empty && entry.index >= 0)
    if (firstVisibleRow) {
      event.preventDefault()
      void focusRowSelector(firstVisibleRow.index)
    }
    return
  }
  if (event.key === 'ArrowUp' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && isRowSelector && !groupRow && rowIndex != null) {
    const firstVisibleRow = visibleRows.value.find(entry => !entry.empty && entry.index >= 0)
    const selectAll = rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-select-all')
    if (firstVisibleRow?.index === rowIndex && selectAll) {
      event.preventDefault()
      selectAll.focus()
    }
    return
  }

  if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    const direction = (event.key === 'ArrowRight' ? 1 : -1) * (localeIsRtl.value ? -1 : 1)
    const selectAll = rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-select-all')
    const isSelectAll = Boolean(target.closest('.ui5-grid-table-select-all'))
    if (isSelectAll && direction > 0 && columns.value.length > 0) {
      event.preventDefault()
      focusHeaderColumn(0, 0)
      return
    }

    if (headerCell && !isInteractiveElement) {
      const headerRowIndex = Number(headerCell.dataset.ui5HeaderRowIndex)
      const cells = headerRows.value[headerRowIndex]?.cells ?? []
      const currentIndex = cells.findIndex(cell => cell.columnIndex === headerColumnIndex)
      const targetHeader = cells[currentIndex + direction]
      if (targetHeader) {
        event.preventDefault()
        focusHeaderCell(targetHeader.columnIndex, headerRowIndex)
      }
      else if (direction < 0 && headerColumnIndex === 0 && rowHeaderVisible.value && selectAll) {
        event.preventDefault()
        ;(selectAll as HTMLElement).focus()
      }
      return
    }

    if (isRowSelector && rowIndex != null && direction > 0 && columns.value.length > 0) {
      event.preventDefault()
      void focusDataCell(rowIndex, 0)
      return
    }

    if (rowActionCell && !isInteractiveElement && rowIndex != null && direction < 0 && columns.value.length > 0) {
      event.preventDefault()
      void focusDataCell(rowIndex, columns.value.length - 1)
      return
    }

    if (dataCell && !isInteractiveElement && Number.isInteger(columnIndex) && rowIndex != null) {
      const targetColumnIndex = columnIndex + direction
      if (targetColumnIndex < 0 && columnIndex === 0 && rowHeaderVisible.value && selectionMode.value !== 'None') {
        event.preventDefault()
        void focusRowSelector(rowIndex)
      }
      else if (targetColumnIndex >= columns.value.length && direction > 0 && hasRowActions.value) {
        event.preventDefault()
        void focusRowActionCell(rowIndex)
      }
      else if (targetColumnIndex >= 0 && targetColumnIndex < columns.value.length) {
        event.preventDefault()
        void focusDataCell(rowIndex, targetColumnIndex)
      }
      return
    }
  }

  if ((event.key === 'Home' || event.key === 'End') && (!isInteractiveElement || target.closest('.ui5-grid-table-select-all')) && !event.shiftKey && !event.altKey && (dataCell || rowActionCell || headerCell || rowActionHeaderCell || isRowSelector || target.closest('.ui5-grid-table-select-all'))) {
    event.preventDefault()
    const tableEdge = event.ctrlKey || event.metaKey
    const selectAll = rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-select-all')
    const isSelectAll = target.closest('.ui5-grid-table-select-all')
    const lastRowIndex = displayRows.value.at(-1)?.index ?? -1

    if (tableEdge && event.key === 'Home') {
      if (rowActionCell && lastRowIndex >= 0) {
        void focusRowActionCell(0)
      }
      else if (isRowSelector) {
        selectAll?.focus()
      }
      else if (dataCell && Number.isInteger(columnIndex) && localProps.columnHeaderVisible && headerRows.value.length > 0) {
        focusHeaderColumn(columnIndex, 0)
      }
      else if (dataCell && Number.isInteger(columnIndex)) {
        void focusDataCell(0, columnIndex)
      }
      else if (headerCell) {
        focusHeaderColumn(headerColumnIndex, 0)
      }
    }
    else if (tableEdge && event.key === 'End') {
      if (rowActionCell && lastRowIndex >= 0) {
        void focusRowActionCell(lastRowIndex)
      }
      else if (isRowSelector || isSelectAll) {
        if (lastRowIndex >= 0)
          void focusRowSelector(lastRowIndex)
      }
      else if ((dataCell || headerCell) && Number.isInteger(dataCell ? columnIndex : headerColumnIndex) && lastRowIndex >= 0) {
        const focusedColumnIndex = dataCell ? columnIndex : headerColumnIndex
        void focusDataCell(lastRowIndex, focusedColumnIndex)
      }
    }
    else if (isRowSelector) {
      if (event.key === 'End' && rowIndex != null && columns.value.length > 0)
        void focusDataCell(rowIndex, 0)
    }
    else if (rowActionCell && rowIndex != null && event.key === 'Home') {
      const targetColumnIndex = computedFixedColumnCount.value > 0 && computedFixedColumnCount.value < columns.value.length
        ? computedFixedColumnCount.value
        : rowHeaderVisible.value ? 0 : -1
      if (targetColumnIndex >= 0)
        void focusDataCell(rowIndex, targetColumnIndex)
    }
    else if (isSelectAll) {
      if (event.key === 'Home' || event.key === 'End') {
        if (columns.value.length > 0)
          focusHeaderColumn(0, 0)
      }
    }
    else if (rowActionHeaderCell && event.key === 'Home') {
      const firstScrollable = computedFixedColumnCount.value < columns.value.length ? computedFixedColumnCount.value : 0
      focusHeaderColumn(firstScrollable, headerRows.value.length - 1)
    }
    else if (headerCell) {
      const fixedCount = computedFixedColumnCount.value
      const hasFixedArea = fixedCount > 0 && fixedCount < columns.value.length
      const spansToFixedEnd = Number(headerCell.getAttribute('colspan') ?? 1) > 1 && headerColumnIndex + Number(headerCell.getAttribute('colspan')) === fixedCount
      const targetColumnIndex = event.key === 'Home'
        ? hasFixedArea && headerColumnIndex > fixedCount ? fixedCount : 0
        : hasFixedArea && headerColumnIndex < fixedCount - 1 && !spansToFixedEnd ? fixedCount - 1 : columns.value.length - 1
      if (event.key === 'End' && headerColumnIndex === columns.value.length - 1 && hasRowActions.value) {
        rootElement.value?.querySelector<HTMLElement>('.sapUiTableRowActionHeaderCell')?.focus()
        return
      }
      if (targetColumnIndex >= 0)
        focusHeaderColumn(targetColumnIndex, Number(headerCell.dataset.ui5HeaderRowIndex))
      else selectAll?.focus()
      if (event.key === 'Home' && headerColumnIndex === 0) {
        if (selectAll)
          selectAll.focus()
        else focusHeaderColumn(0, Number(headerCell.dataset.ui5HeaderRowIndex))
      }
    }
    else if (dataCell && Number.isInteger(columnIndex) && rowIndex != null) {
      if (event.key === 'Home' && columnIndex === 0 && rowHeaderVisible.value && selectionMode.value !== 'None') {
        void focusRowSelector(rowIndex)
      }
      else {
        const fixedCount = computedFixedColumnCount.value
        const hasFixedArea = fixedCount > 0 && fixedCount < columns.value.length
        const targetColumnIndex = event.key === 'Home'
          ? hasFixedArea && columnIndex > fixedCount ? fixedCount : 0
          : hasFixedArea && columnIndex < fixedCount - 1 ? fixedCount - 1 : columns.value.length - 1
        if (event.key === 'End' && columnIndex === columns.value.length - 1 && hasRowActions.value) {
          void focusRowActionCell(rowIndex)
          return
        }
        if (targetColumnIndex >= 0 && targetColumnIndex !== columnIndex)
          void focusDataCell(rowIndex, targetColumnIndex)
      }
    }
    return
  }

  if (headerCell && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && !isInteractiveElement && !event.shiftKey && !event.altKey && Number.isInteger(headerColumnIndex)) {
    event.preventDefault()
    const currentHeaderRowIndex = Number(headerCell.dataset.ui5HeaderRowIndex)
    const targetHeaderRowIndex = currentHeaderRowIndex + (event.key === 'ArrowDown' ? 1 : -1)
    if (targetHeaderRowIndex >= 0 && targetHeaderRowIndex < headerRows.value.length) {
      const targetHeader = headerRows.value[targetHeaderRowIndex].cells.find(({ columnIndex: start, span }) => headerColumnIndex >= start && headerColumnIndex < start + span)
      if (targetHeader)
        focusHeaderCell(targetHeader.columnIndex, targetHeaderRowIndex)
    }
    else if (event.key === 'ArrowDown' && targetHeaderRowIndex === headerRows.value.length) {
      const firstRow = visibleRows.value[0]?.index ?? displayRows.value[0]?.index
      if (firstRow != null)
        void focusDataCell(firstRow, headerColumnIndex)
    }
    return
  }

  if (dataCell && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !isInteractiveElement && Number.isInteger(columnIndex)) {
    const direction = event.key === 'ArrowRight' ? (localeIsRtl.value ? -1 : 1) : (localeIsRtl.value ? 1 : -1)
    const targetColumnIndex = Math.max(0, Math.min(columns.value.length - 1, columnIndex + direction))
    if (rowIndex != null && targetColumnIndex !== columnIndex) {
      event.preventDefault()
      void focusDataCell(rowIndex, targetColumnIndex)
    }
    return
  }

  if ((event.key !== 'ArrowDown' && event.key !== 'ArrowUp') || rowIndex == null || isInteractiveElement)
    return
  if (event.key === 'ArrowUp' && rowIndex === 0 && !event.shiftKey && dataCell && Number.isInteger(columnIndex) && headerRows.value.length > 0) {
    event.preventDefault()
    const targetHeader = headerRows.value.at(-1)?.cells.find(({ columnIndex: start, span }) => columnIndex >= start && columnIndex < start + span)
    if (targetHeader)
      focusHeaderCell(targetHeader.columnIndex, headerRows.value.length - 1)
    return
  }
  const direction = event.key === 'ArrowDown' ? 1 : -1

  if (event.shiftKey) {
    event.preventDefault()
    event.stopPropagation()
    if ((dataCell || rowActionCell || isRowSelector) && (selectionMode.value !== 'MultiToggle' || !keyboardRangeSelection))
      return

    const targetIndex = nextSelectableRowIndex(rowIndex, direction)
    if (!keyboardRangeSelection)
      beginKeyboardRangeSelection(rowIndex)
    if (targetIndex !== rowIndex) {
      applyKeyboardRangeSelection(targetIndex)
      if (dataCell && Number.isInteger(columnIndex))
        void focusDataCell(targetIndex, columnIndex)
      else if (rowActionCell)
        void focusRowActionCell(targetIndex)
      else void focusRowSelector(targetIndex)
    }
    return
  }

  const targetIndex = Math.max(0, Math.min(displayRows.value.length - 1, rowIndex + direction))

  if ((!isRowSelector && !dataCell && !rowActionCell) || targetIndex === rowIndex)
    return
  event.preventDefault()
  if (dataCell && Number.isInteger(columnIndex))
    void focusDataCell(targetIndex, columnIndex)
  else if (rowActionCell)
    void focusRowActionCell(targetIndex)
  else void focusRowSelector(targetIndex)
}
function onBlockedInteraction(event: Event) {
  if (!blockedValue.value && (!busyInteractionBlocked.value || !(event.target instanceof Element) || !event.target.closest('.sapUiTableCnt')))
    return
  const busyIndicator = rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-busy')
  if (event.target === blockedLayerElement.value || event.target === busyIndicator) {
    if (event instanceof KeyboardEvent) {
      if (event.key === 'Tab')
        return
      if (blockedValue.value && event.target === blockedLayerElement.value && ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(event.key)) {
        event.preventDefault()
        event.stopImmediatePropagation()
        void forwardBlockedArrowKey(event)
        return
      }
      event.preventDefault()
      event.stopImmediatePropagation()
    }
    else if (event.type === 'pointerdown' || event.type === 'touchstart') {
      event.stopImmediatePropagation()
    }
    return
  }
  event.preventDefault()
  event.stopImmediatePropagation()
}
async function forwardBlockedArrowKey(event: KeyboardEvent) {
  const root = rootElement.value
  const target = root?.querySelector<HTMLElement>('.sapUiTableCell[tabindex="0"]')
  if (!root || !target)
    return
  blockedArrowNavigation = true
  for (const child of Array.from(root.children)) {
    if (child !== blockedLayerElement.value && child instanceof HTMLElement)
      child.inert = false
  }
  let defaultPrevented = false
  const forwardedEvent = {
    target,
    key: event.key,
    shiftKey: event.shiftKey,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    get defaultPrevented() { return defaultPrevented },
    preventDefault() { defaultPrevented = true },
    stopPropagation() {},
    stopImmediatePropagation() {},
  } as unknown as KeyboardEvent
  onTableKeydown(forwardedEvent)
  await nextTick()
  await nextTick()
  blockedArrowNavigation = false
  syncBlockedChildren()
}
function onTableKeypress(event: KeyboardEvent) {
  if ((event.key !== '+' && event.key !== '-') || event.ctrlKey || event.metaKey || event.altKey || !(event.target instanceof Element))
    return

  const target = event.target
  const groupRow = target.closest<HTMLElement>('[data-ui5-group-row-index]')
  if (groupRow) {
    const groupIndex = Number(groupRow.dataset.ui5GroupRowIndex)
    if (Number.isInteger(groupIndex))
      toggleGroup(groupIndex, event.key === '+')
    return
  }
  const cell = target.closest<HTMLElement>('.sapUiTableDataCell, .sapUiTableRowActionCell')
  if (!cell)
    return

  const isInteractiveElement = Boolean(target.closest('input, textarea, select, button, a, [contenteditable="true"]'))
  tableActionModeActive = isInteractiveElement || focusFirstInteractiveElement(cell)
}
function onTableKeyup(event: KeyboardEvent) {
  if (event.key === 'Shift')
    keyboardRangeSelection = null

  if (!(event.target instanceof Element) || (event.key !== ' ' && event.key !== 'Enter') || event.ctrlKey || event.metaKey || event.altKey || (event.shiftKey && event.key !== ' '))
    return

  const target = event.target
  if (event.key === ' ') {
    const header = target.closest<HTMLElement>('.sapUiTableHeaderDataCell')
    if (header === target) {
      const columnIndex = Number(header.dataset.ui5ColumnIndex)
      const column = Number.isInteger(columnIndex) ? columns.value[columnIndex] : undefined
      if (column)
        openColumnMenuForColumn(column)
      return
    }
  }
  const cell = target.closest<HTMLElement>('.sapUiTableDataCell')
  const rowActionCell = target.closest<HTMLElement>('.sapUiTableRowActionCell')
  const activeCell = cell ?? rowActionCell
  const rowIndex = rowIndexFromKeyboardTarget(target)
  const columnIndex = Number(cell?.dataset.ui5ColumnIndex)
  const entry = rowIndex == null ? undefined : displayRows.value[rowIndex]
  const column = Number.isInteger(columnIndex) ? columns.value[columnIndex] : undefined
  const isInteractiveElement = Boolean(target.closest('input, textarea, select, button, a, [contenteditable="true"]'))
  if (!activeCell || rowIndex == null || !entry || entry.groupHeader || (!rowActionCell && (!column || isInteractiveElement)))
    return

  if (cell && column) {
    const cellClickEvent = emitCellClick(cell, entry, column, columnIndex)
    if (cellClickEvent.defaultPrevented)
      return
  }

  const rowSelectionAllowed = (hasSelectionPlugin() || selectionMode.value !== 'None')
    && (localProps.selectionBehavior === 'Row' || localProps.selectionBehavior === 'RowOnly')
  if (rowSelectionAllowed) {
    toggleRow(rowIndex, event.shiftKey)
    if (event.shiftKey && !hasSelectionPlugin())
      beginKeyboardRangeSelection(rowIndex)
  }
  else if (!hasCellClickListeners()) {
    tableActionModeActive = focusFirstInteractiveElement(activeCell)
  }
}
function onRowSelectorKeydown(event: KeyboardEvent) {
  if (event.key === ' ' || event.key === 'Enter')
    event.preventDefault()
}
function selectFromRowSelector(index: number, range = false) {
  if (localProps.selectionBehavior === 'RowOnly')
    return false
  toggleRow(index, range)
  return true
}
function onRowSelectorKeyup(event: KeyboardEvent, index: number) {
  if (event.target instanceof Element && event.target.closest('[data-ui5-group-row-index]'))
    return
  if (event.repeat)
    return
  if (event.key !== ' ' && event.key !== 'Enter')
    return
  if (!selectFromRowSelector(index)) {
    keyboardRangeSelection = null
    return
  }
  if (event.shiftKey)
    beginKeyboardRangeSelection(index)
  else keyboardRangeSelection = null
}
function toggleAllRows() {
  const plugin = getSelectionPlugin()
  if (plugin) {
    if (!runtimePluginActive(plugin))
      return
    const rowIndex = selectableRowIndices.value[0] ?? -1
    if (plugin.onHeaderSelectorPress) {
      updatePluginSelection(rowIndex, plugin.onHeaderSelectorPress())
      return
    }
    if (allRowsSelected.value && plugin.clearSelection) {
      updatePluginSelection(rowIndex, plugin.clearSelection())
      return
    }
    if (!allRowsSelected.value && plugin.selectAll) {
      updatePluginSelection(rowIndex, plugin.selectAll())
      return
    }
    return
  }
  if (selectionMode.value !== 'MultiToggle' || !localProps.enableSelectAll)
    return
  const next = new Set<number>()
  if (!allRowsSelected.value)
    selectAllIndices.value.forEach(index => next.add(index))
  selectedKeys.value = next
  const selectingAll = next.size > 0
  const leadIndex = selectAllIndices.value[0] ?? -1
  emitSelection(selectingAll ? leadIndex : -1, selectingAll, true, selectingAll ? leadIndex : -1)
}
/** Scrolling by keyboard, wheel or scrollbar; page navigation keeps the page that the owner set. */
function scrollRowsTo(index: number, fromScroll = false) {
  return pageNavigation.value ? api : setFirstVisibleRow(index, fromScroll)
}
function setFirstVisibleRow(index: number, fromScroll = false) {
  const requestedIndex = index ?? 0
  if (requestedIndex < 0) {
    console.error('The index of the first visible row must be greater than or equal to 0. The value has been set to 0.')
  }
  if (typeof requestedIndex !== 'number' || (!Number.isNaN(requestedIndex) && !Number.isInteger(requestedIndex)))
    throw new Error(`"${String(requestedIndex)}" is of type ${typeof requestedIndex}, expected int for property "firstVisibleRow" of Element sap.ui.table.Table#${getId()}`)
  const maxIndex = rowContextsAvailable.value ? maxFirstVisibleRow.value : Number.MAX_SAFE_INTEGER
  const nextIndex = Math.min(maxIndex, Math.max(0, requestedIndex))
  const changed = nextIndex !== firstVisibleRow.value
  firstVisibleRow.value = nextIndex
  if (changed) {
    closeRowContextMenus()
    firstVisibleRowChangeWasScroll = fromScroll && Boolean(bindingValue.value?.requestContexts)
    emit('update:firstVisibleRow', nextIndex)
    emitTableEvent('firstVisibleRowChanged', { firstVisibleRow: nextIndex })
  }
  const scrollbar = verticalScrollbar.value
  if (scrollbar && verticalScrollRowFraction.value > 0)
    scrollbar.scrollTop = nextIndex * verticalScrollRowFraction.value
  return api
}

function logManagedRowsOperation(method: string) {
  console.error(`The control manages the rows aggregation. The method "${method}" cannot be used programmatically!`)
}
function addRow(_row: DataRow) {
  logManagedRowsOperation('addRow')
  return api
}
function insertRow(_row: DataRow, _index: number) {
  logManagedRowsOperation('insertRow')
  return api
}
function removeRow(_row: number | DataRow) {
  logManagedRowsOperation('removeRow')
  return null
}
function removeAllRows() {
  logManagedRowsOperation('removeAllRows')
  return []
}
function destroyRows() {
  logManagedRowsOperation('destroyRows')
  return api
}

let pendingWheelRows = 0
let wheelScrollFrame = 0
function flushWheelScroll() {
  wheelScrollFrame = 0
  const rowsToScroll = pendingWheelRows
  pendingWheelRows = 0
  if (rowsToScroll)
    scrollRowsTo(firstVisibleRow.value + rowsToScroll, true)
}
function scheduleWheelScroll(rows: number) {
  pendingWheelRows += rows
  if (!wheelScrollFrame)
    wheelScrollFrame = requestAnimationFrame(flushWheelScroll)
}
function onGridWheel(event: WheelEvent) {
  if (!verticalScrollbarRequired.value)
    return
  const verticalDelta = Math.abs(event.deltaY) > Math.abs(event.deltaX)
  const scrollDelta = verticalDelta ? event.deltaY : event.deltaX
  if ((verticalDelta && event.shiftKey) || !verticalDelta || scrollDelta === 0)
    return
  // sap.ui.table Scrolling#onMouseWheelScrolling scrolls rows even when a cell editor (Input, Select,
  // ComboBox, Button, ...) has focus; only a textarea that can scroll itself keeps the wheel. Open
  // dropdown lists render in popups outside the row container and scroll themselves.
  // A popup that contains the table itself (the table sits in a Dialog) does not keep the wheel; only a popup inside the table does.
  const popup = event.target instanceof Element ? event.target.closest('.sapMPopup-CTX, .sapMSltPicker, .sapMComboBoxBasePicker, .ui5-vue-select-picker') : null
  if (popup && !(event.currentTarget instanceof Node && popup.contains(event.currentTarget)))
    return
  if (event.target instanceof HTMLTextAreaElement && event.target.clientHeight < event.target.scrollHeight)
    return
  const pendingFirstVisibleRow = Math.min(maxFirstVisibleRow.value, Math.max(0, firstVisibleRow.value + pendingWheelRows))
  if ((scrollDelta > 0 && pendingFirstVisibleRow >= maxFirstVisibleRow.value) || (scrollDelta < 0 && pendingFirstVisibleRow <= 0))
    return
  let rowsToScroll: number
  if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL) {
    const rows = scrollDelta / effectiveRowHeight.value
    rowsToScroll = rows >= 0 ? Math.max(1, Math.floor(rows)) : Math.min(-1, Math.ceil(rows))
  }
  else if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    rowsToScroll = scrollDelta
  }
  else {
    rowsToScroll = scrollDelta * visibleRowCount.value
  }
  const nextIndex = Math.min(maxFirstVisibleRow.value, Math.max(0, pendingFirstVisibleRow + rowsToScroll))
  const acceptedRows = nextIndex - pendingFirstVisibleRow
  if (!acceptedRows)
    return
  event.preventDefault()
  event.stopPropagation()
  leaveActionMode()
  scheduleWheelScroll(acceptedRows)
}
/**
 * KeyboardExtension#setActionMode(false): move focus from a cell editor back to its cell. Editors
 * such as sap.m.Select close their dropdown on focus leave, as in UI5.
 */
function leaveActionMode() {
  const active = typeof document === 'undefined' ? null : document.activeElement
  if (tableActionModeActive && active instanceof HTMLElement && rootElement.value?.contains(active)) {
    const cell = active.closest<HTMLElement>('.sapUiTableDataCell, .sapUiTableHeaderDataCell, .sapUiTableRowActionCell, .sapUiTableRowSelectionCell, .sapUiTableRowSelectionHeaderCell')
    if (cell && cell !== active)
      cell.focus({ preventScroll: true })
  }
  tableActionModeActive = false
}
function onVerticalScrollbarScroll() {
  closeCellFilterMenu()
  const scrollbar = verticalScrollbar.value
  if (scrollbar && verticalScrollRowFraction.value > 0) {
    scrollRowsTo(Math.round(scrollbar.scrollTop / verticalScrollRowFraction.value), true)
    showVerticalScrollHandle()
  }
}
function updateScrollHandlePosition() {
  const scrollbar = verticalScrollbar.value
  if (!scrollbar)
    return
  const trackSize = scrollbar.clientHeight
  const thumbSize = Math.max(25, trackSize * (trackSize / Math.max(trackSize, scrollbar.scrollHeight)))
  const thumbOffset = verticalScrollRange.value > 0
    ? scrollbar.scrollTop / verticalScrollRange.value * (trackSize - thumbSize)
    : 0
  scrollHandleTop.value = scrollbar.offsetTop + thumbOffset + thumbSize / 2
}
function showVerticalScrollHandle(force = false) {
  if (localProps.showScrollHandle === 'Off' || (!force && localProps.showScrollHandle !== 'On' && !touchScrollActive.value && !scrollHandleDragCleanup))
    return
  updateScrollHandlePosition()
  scrollHandleVisible.value = true
  clearTimeout(scrollHandleHideTimeout)
  scrollHandleHideTimeout = setTimeout(() => {
    if (!scrollHandleDragCleanup)
      scrollHandleVisible.value = false
    scrollHandleHideTimeout = undefined
  }, 3000)
}
function onTableTouchStart() {
  touchScrollActive.value = true
  clearTimeout(touchScrollEndTimeout)
}
function onTableTouchEnd() {
  clearTimeout(touchScrollEndTimeout)
  touchScrollEndTimeout = setTimeout(() => {
    touchScrollActive.value = false
    touchScrollEndTimeout = undefined
  }, 3000)
}
function onScrollHandlePointerDown(event: PointerEvent) {
  if (event.button !== 0 || !verticalScrollbar.value)
    return
  event.preventDefault()
  const scrollbar = verticalScrollbar.value
  const startY = event.clientY
  const startScrollTop = scrollbar.scrollTop
  const trackSize = scrollbar.clientHeight
  const thumbSize = Math.max(25, trackSize * (trackSize / Math.max(trackSize, scrollbar.scrollHeight)))
  const dragTrackSize = trackSize - thumbSize
  const move = (moveEvent: PointerEvent) => {
    if (dragTrackSize <= 0)
      return
    const scrollTop = startScrollTop + ((moveEvent.clientY - startY) / dragTrackSize) * verticalScrollRange.value
    scrollbar.scrollTop = Math.max(0, Math.min(verticalScrollRange.value, scrollTop))
    updateScrollHandlePosition()
  }
  const cleanup = () => {
    document.removeEventListener('pointermove', move)
    document.removeEventListener('pointerup', end)
    document.removeEventListener('pointercancel', end)
    scrollHandleDragCleanup = undefined
  }
  function end() {
    cleanup()
    showVerticalScrollHandle(true)
  }
  scrollHandleDragCleanup = cleanup
  if (scrollHandleHideTimeout) {
    clearTimeout(scrollHandleHideTimeout)
    scrollHandleHideTimeout = undefined
  }
  scrollHandleVisible.value = true
  updateScrollHandlePosition()
  document.addEventListener('pointermove', move)
  document.addEventListener('pointerup', end)
  document.addEventListener('pointercancel', end)
}
function onPaste(event: ClipboardEvent) {
  if (event.defaultPrevented || (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable=true]')))
    return
  const text = event.clipboardData?.getData('text/plain') ?? ''
  if (!text)
    return
  const pasteEvent: Ui5TablePasteEvent = {
    data: text.split(/\r?\n/).filter((line, index, lines) => line !== '' || index < lines.length - 1).map(line => line.split('\t')),
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('paste', pasteEvent)
  if (!pasteEvent.defaultPrevented)
    emit('pasteText', text)
}

function resolveColumn(column: ColumnRef): Ui5TableColumnDefinition | undefined {
  if (typeof column === 'number')
    return orderedColumnList.value[column]
  if (typeof column === 'string')
    return registeredColumnList.value.find(item => item.property === column || (item as any).id === column)
  const lookup = registeredColumnLookup.value
  return lookup.get(column) ?? lookup.get(toRaw(column))
}
function observeBindingQuery(binding: Ui5TableBindingLike<DataRow> | undefined, result: unknown) {
  if (!binding || !result || typeof (result as PromiseLike<unknown>).then !== 'function')
    return

  pendingBindingQueryRequests.set(binding, (pendingBindingQueryRequests.get(binding) ?? 0) + 1)
  const finish = (succeeded: boolean) => {
    const pendingCount = (pendingBindingQueryRequests.get(binding) ?? 1) - 1
    if (pendingCount > 0)
      pendingBindingQueryRequests.set(binding, pendingCount)
    else
      pendingBindingQueryRequests.delete(binding)
    if (succeeded && pendingCount === 0 && bindingValue.value === binding)
      void requestVisibleContexts()
  }
  void Promise.resolve(result).then(
    () => finish(true),
    () => {
      // The binding owns its request error state; the table API remains synchronous.
      finish(false)
    },
  )
}
function applyBindingQuery(binding: Ui5TableBindingLike<DataRow> | undefined, changed: 'sort' | 'filter') {
  if (!binding)
    return
  const sorters = sortCriteria.value.map(item => ({ path: item.property, descending: item.order === 'Descending' }))
  const filters = filterCriteria.value.map(item => ({
    path: item.property,
    operator: item.operator,
    value1: item.value,
    ...(item.value2 === undefined ? {} : { value2: item.value2 }),
  }))
  if (binding.applyQuery) {
    observeBindingQuery(binding, binding.applyQuery(sorters, filters, 'Control'))
    return
  }
  if (changed === 'sort') {
    observeBindingQuery(binding, sorters.length ? binding.sort?.(sorters) : binding.sort?.())
  }
  else {
    observeBindingQuery(binding, binding.filter?.(filters, 'Control'))
  }
}
function propertyFor(column: Ui5TableColumnDefinition, kind: 'sort' | 'filter') {
  return kind === 'sort' ? column.sortProperty ?? '' : column.filterProperty ?? ''
}
function setColumnState(column: Ui5TableColumnDefinition, property: 'filtered' | 'filterValue' | 'grouped' | 'sorted' | 'sortOrder' | 'visible', value: unknown) {
  setUi5TableColumnProperty(column, property, value)
  Object.assign(column, { [property]: value })
}
function sort(column?: ColumnRef, sortOrder: Ui5TableSortOrder = 'Ascending', add = false) {
  const resolved = column === undefined ? undefined : resolveColumn(column)
  if (column !== undefined && !resolved)
    return
  const target = resolved
  if (target) {
    if (!target.sortProperty)
      return
    const event = {
      column: target,
      sortOrder,
      columnAdded: Boolean(add && sortOrder !== 'None'),
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true },
    }
    emitTableEvent('sort', event)
    if (event.defaultPrevented)
      return
  }
  if (!target) {
    sortCriteria.value.forEach((item) => {
      setColumnState(item.column, 'sortOrder', 'None')
      setColumnState(item.column, 'sorted', false)
    })
    sortCriteria.value = []
    const binding = getBinding('rows')
    applyBindingQuery(binding, 'sort')
    clearSelectionState()
    setFirstVisibleRow(0)
    return
  }
  const property = propertyFor(target, 'sort')
  const targetIndex = sortCriteria.value.findIndex(item => item.column.id === target.id)
  if (sortOrder === 'None') {
    sortCriteria.value = sortCriteria.value.filter(item => item.column.id !== target.id)
    setColumnState(target, 'sortOrder', 'None')
    setColumnState(target, 'sorted', false)
  }
  else {
    if (!add) {
      sortCriteria.value.forEach((item) => {
        setColumnState(item.column, 'sortOrder', 'None')
        setColumnState(item.column, 'sorted', false)
      })
      sortCriteria.value = [{ property, order: sortOrder, column: target }]
    }
    else if (targetIndex >= 0) {
      const next = [...sortCriteria.value]
      next[targetIndex] = { property, order: sortOrder, column: target }
      sortCriteria.value = next
    }
    else {
      sortCriteria.value = [...sortCriteria.value, { property, order: sortOrder, column: target }]
    }
    setColumnState(target, 'sortOrder', sortOrder)
    setColumnState(target, 'sorted', true)
  }
  const binding = bindingValue.value
  applyBindingQuery(binding, 'sort')
  clearSelectionState()
  setFirstVisibleRow(0)
}
function filterForColumn(column: Ui5TableColumnDefinition): FilterCriterion | undefined {
  const value = column.filterValue ?? ''
  if (!value)
    return
  const property = propertyFor(column, 'filter')
  let filterOperator = column.filterOperator || ''
  let filterValues = [value]
  if (!filterOperator) {
    // Same result as /(.*)\s*\.\.\s*(.*)/ (greedy split at the last "..") without super-linear backtracking.
    const rangeSeparator = value.lastIndexOf('..')
    const between = rangeSeparator < 0 ? null : [value, value.slice(0, rangeSeparator), value.slice(rangeSeparator + 2).replace(/^\s+/, '')] as const
    if (value.startsWith('!=')) {
      filterOperator = 'NE'
      filterValues = [value.slice(2)]
    }
    else if (value.startsWith('<=')) {
      filterOperator = 'LE'
      filterValues = [value.slice(2)]
    }
    else if (value.startsWith('>=')) {
      filterOperator = 'GE'
      filterValues = [value.slice(2)]
    }
    else if (value.startsWith('=')) {
      filterOperator = 'EQ'
      filterValues = [value.slice(1)]
    }
    else if (value.startsWith('<')) {
      filterOperator = 'LT'
      filterValues = [value.slice(1)]
    }
    else if (value.startsWith('>')) {
      filterOperator = 'GT'
      filterValues = [value.slice(1)]
    }
    else if (between && between[1] && between[2]) {
      filterOperator = 'BT'
      filterValues = [between[1], between[2]]
    }
    else if (between && between[1]) {
      filterOperator = 'GE'
      filterValues = [between[1]]
    }
    else if (between && between[2]) {
      filterOperator = 'LE'
      filterValues = [between[2]]
    }
    else if ((!column.filterType || isUi5StringFilterType(column.filterType)) && value.startsWith('*') && value.endsWith('*')) {
      filterOperator = 'Contains'
      filterValues = [value.slice(1, -1)]
    }
    else if ((!column.filterType || isUi5StringFilterType(column.filterType)) && value.startsWith('*')) {
      filterOperator = 'EndsWith'
      filterValues = [value.slice(1)]
    }
    else if ((!column.filterType || isUi5StringFilterType(column.filterType)) && value.endsWith('*')) {
      filterOperator = 'StartsWith'
      filterValues = [value.slice(0, -1)]
    }
  }
  let parsedValues: unknown[] = filterValues
  let parseSucceeded = true
  if (column.filterType) {
    try {
      const filterType = column.filterType as { parseValue?: (value: string, sourceType: string) => unknown }
      parsedValues = filterValues.map((filterValue) => {
        if (typeof column.filterType === 'function')
          return (column.filterType as (value: string) => unknown)(filterValue)
        if (typeof filterType.parseValue === 'function')
          return filterType.parseValue(filterValue, 'string')
        return filterValue
      })
    }
    catch {
      parseSucceeded = false
    }
  }
  if (!parseSucceeded)
    return
  const defaultOperator = !column.filterType || isUi5StringFilterType(column.filterType) ? 'Contains' : 'EQ'
  const operator = filterOperator || column.defaultFilterOperator || defaultOperator
  return { property, value: parsedValues[0], value2: parsedValues[1], operator, column }
}
function filter(column: ColumnRef, value: string | null = '') {
  const resolved = resolveColumn(column)
  if (!resolved)
    return
  value = value ?? ''
  if (typeof value !== 'string')
    throw new Error('The filter value is not a string')
  if (!resolved.filterProperty)
    return
  const event = {
    column: resolved,
    value,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('filter', event)
  if (event.defaultPrevented)
    return
  setColumnState(resolved, 'filterValue', value)
  setColumnState(resolved, 'filtered', Boolean(value))
  filterCriteria.value = registeredColumnList.value.flatMap((registeredColumn) => {
    const criterion = filterForColumn(registeredColumn)
    return criterion ? [criterion] : []
  })
  const binding = bindingValue.value
  applyBindingQuery(binding, 'filter')
  clearSelectionState()
  setFirstVisibleRow(0)
}
function hasSelectionPlugin() {
  return Boolean(getSelectionPlugin())
}
function isSelectionPlugin(plugin: Ui5TablePluginAdapter) {
  const instance = plugin as Ui5TablePluginAdapter & { isA?: (type: string) => boolean, getMetadata?: () => { getName?: () => string } }
  if (instance.isA?.('sap.ui.table.plugins.SelectionPlugin'))
    return true
  const type = instance.type ?? instance.getMetadata?.().getName?.()
  return typeof type === 'string' && /(?:^|\.)(?:SelectionPlugin|MultiSelectionPlugin|BindingSelection|ODataV4(?:Single|Multi)?Selection)$/.test(type)
}
function getSelectionPlugin() {
  return pluginValues.value.find(isSelectionPlugin)
    ?? dependentValues.value.filter(isPluginAdapter).find(isSelectionPlugin)
}
function refreshPluginSelection() {
  const plugin = getSelectionPlugin()
  pluginSelectedIndices.value = plugin?.isSelected
    ? displayRows.value.flatMap((entry) => {
        if (entry.groupHeader || entry.summary)
          return []
        return plugin.isSelected!(selectionPluginRow(entry)) ? [entry.index] : []
      })
    : plugin ? [] : null
}
function selectionPluginRow(entry: DisplayRow): Ui5TablePluginRow {
  const bindingContext = contextForIndex(entry.index)
  return {
    index: entry.sourceIndex,
    row: entry.row,
    bindingContext,
    getIndex: () => entry.sourceIndex,
    getBindingContext: () => bindingContext,
  }
}
function syncSelectionPluginListeners() {
  const selectionPlugin = getSelectionPlugin()
  const currentPlugins = new Set(selectionPlugin?.attachSelectionChange ? [selectionPlugin] : [])
  for (const [plugin, handler] of selectionPluginListeners) {
    if (currentPlugins.has(plugin))
      continue
    plugin.detachSelectionChange?.(handler)
    selectionPluginListeners.delete(plugin)
  }
  for (const plugin of currentPlugins) {
    if (selectionPluginListeners.has(plugin) || !plugin.attachSelectionChange)
      continue
    const handler = () => refreshPluginSelection()
    plugin.attachSelectionChange(handler)
    selectionPluginListeners.set(plugin, handler)
  }
  refreshPluginSelection()
}
function assertBuiltInSelectionApi(method: string) {
  if (hasSelectionPlugin())
    throw new Error(`Unsupported operation: sap.ui.table.Table#${method} must not be called if a selection plugin is applied.`)
}
function getSelectedIndices() {
  assertBuiltInSelectionApi('getSelectedIndices')
  return [...selectedIndices.value]
}
function getSelectedIndex() {
  assertBuiltInSelectionApi('getSelectedIndex')
  return selectedLeadIndex.value
}
function isIndexSelected(index: number) {
  assertBuiltInSelectionApi('isIndexSelected')
  return selectedIndexSet.value.has(index)
}
function clearSelectionState(silent = false) {
  selectedKeys.value = new Set()
  if (silent) {
    selectedLeadIndex.value = -1
    lastEmittedSelection = new Set()
    lastEmittedLeadIndex = -1
    return
  }
  emitSelection(-1, false, false, -1)
}
function clearSelection() {
  assertBuiltInSelectionApi('clearSelection')
  clearSelectionState()
  return api
}
function selectAll() {
  assertBuiltInSelectionApi('selectAll')
  if (selectionMode.value !== 'MultiToggle' || !localProps.enableSelectAll)
    return api
  selectedKeys.value = new Set(selectAllIndices.value)
  const leadIndex = 0
  emitSelection(leadIndex, true, false, leadIndex)
  return api
}
function applySelectionInterval(from: number, to: number, add: boolean, remove = false) {
  if (selectionMode.value === 'None')
    return api
  console.assert(typeof from === 'number', 'iFromIndex must be an integer')
  console.assert(typeof to === 'number', 'iToIndex must be an integer')
  const previousLeadIndex = selectedLeadIndex.value
  const singleIndex = selectionMode.value === 'Single' ? to : undefined
  const start = singleIndex ?? Math.min(from, to)
  const end = singleIndex ?? Math.max(from, to)
  const next = remove || (add && selectionMode.value !== 'Single') ? new Set(selectedKeys.value) : new Set<number>()
  for (let index = start; index <= end; index++) {
    if (displayRows.value[index]?.groupHeader || displayRows.value[index]?.summary)
      continue
    if (remove)
      next.delete(index)
    else next.add(index)
  }
  selectedKeys.value = next
  const leadIndex = remove
    ? previousLeadIndex >= start && previousLeadIndex <= end ? -1 : previousLeadIndex
    : to
  emitSelection(leadIndex, false, false, leadIndex)
  return api
}
function addSelectionInterval(from: number, to: number) {
  assertBuiltInSelectionApi('addSelectionInterval')
  return applySelectionInterval(from, to, true)
}
function setSelectionInterval(from: number, to: number) {
  assertBuiltInSelectionApi('setSelectionInterval')
  return applySelectionInterval(from, to, false)
}
function removeSelectionInterval(from: number, to: number) {
  assertBuiltInSelectionApi('removeSelectionInterval')
  return applySelectionInterval(from, to, true, true)
}
function applySelectedIndex(index: number) {
  if (typeof index !== 'number' || (!Number.isNaN(index) && !Number.isInteger(index)))
    throw new Error(`"${String(index)}" is of type ${typeof index}, expected int for property "selectedIndex" of Element sap.ui.table.Table#${getId()}`)
  if (Number.isNaN(index))
    return api
  if (selectionMode.value === 'None')
    return api
  if (index === -1) {
    clearSelectionState()
    return api
  }
  if (displayRows.value[index]?.groupHeader || displayRows.value[index]?.summary)
    return api
  selectedKeys.value = new Set([index])
  emitSelection(index, false, false, index)
  return api
}
function setSelectedIndex(index: number) {
  assertBuiltInSelectionApi('setSelectedIndex')
  const result = applySelectedIndex(index)
  if (selectedIndexPropertyValue.value !== index) {
    selectedIndexPropertyValue.value = index
    emit('update:selectedIndex', index)
  }
  return result
}
function setSelectionMode(mode: Ui5TableSelectionMode | 'Multi' | null | undefined) {
  if (hasSelectionPlugin()) {
    console.error('If a selection plugin is applied to the table, the selection mode is controlled by the plugin.')
    return api
  }
  const next = mode ?? 'MultiToggle'
  assertSelectionMode(next)
  return updateSelectionMode(next)
}
function assertSelectionMode(mode: unknown): asserts mode is Ui5TableSelectionMode | 'Multi' {
  if (mode === 'None' || mode === 'Single' || mode === 'Multi' || mode === 'MultiToggle')
    return
  throw new Error(`"${String(mode)}" is of type ${typeof mode}, expected sap.ui.table.SelectionMode for property "selectionMode" of Element sap.ui.table.Table#${getId()}`)
}
function setSelectionModeFromPlugin(mode: Ui5TableSelectionMode | 'Multi') {
  return updateSelectionMode(mode)
}
function updateSelectionMode(mode: Ui5TableSelectionMode | 'Multi') {
  const normalized = normalizeSelectionMode(mode)
  if (selectionMode.value === normalized)
    return api
  selectionMode.value = normalized
  emit('update:selectionMode', normalized)
  // OpenUI5's SelectionModelSelection clears the current selection whenever
  // the mode changes.
  clearSelectionState()
  return api
}
function syncGroupByColumn() {
  const groupByColumn = groupByValue.value ? resolveColumn(groupByValue.value) : undefined
  registeredColumnList.value.forEach((column) => {
    setColumnState(column, 'grouped', Boolean(enableGroupingValue.value && groupByColumn && column.id === groupByColumn.id))
  })
}
function restoreClientGroupingSort(binding: Ui5TableBindingLike<DataRow>) {
  if (!clientGroupingSortSnapshots.has(binding))
    return
  const sorters = clientGroupingSortSnapshots.get(binding)
  observeBindingQuery(binding, binding.sort?.(Array.isArray(sorters) ? sorters as never : undefined))
  clientGroupingSortSnapshots.delete(binding)
}
function restoreActiveClientGroupingSort() {
  if (activeClientGroupingSort)
    restoreClientGroupingSort(activeClientGroupingSort.binding)
  activeClientGroupingSort = undefined
}
function syncClientGroupingSort() {
  const groupingColumn = groupByValue.value ? resolveColumn(groupByValue.value) : undefined
  const binding = bindingValue.value
  const property = enableGroupingValue.value
    && externalBindingSupportsClientGrouping.value
    && groupingColumn?.grouped === true
    && groupingColumn?.sortProperty
    ? propertyFor(groupingColumn, 'sort')
    : undefined

  if (!binding || !property || !binding.sort) {
    restoreActiveClientGroupingSort()
    return
  }

  if (activeClientGroupingSort?.binding === binding && activeClientGroupingSort.property === property)
    return
  if (activeClientGroupingSort)
    restoreActiveClientGroupingSort()

  if (!clientGroupingSortSnapshots.has(binding)) {
    const sortState = binding as typeof binding & { sorters?: { value?: unknown }, aSorters?: unknown[] | null }
    const sorters = Array.isArray(sortState.sorters?.value)
      ? [...sortState.sorters.value]
      : Array.isArray(sortState.aSorters)
        ? [...sortState.aSorters]
        : undefined
    clientGroupingSortSnapshots.set(binding, sorters)
  }

  observeBindingQuery(binding, binding.sort([{ path: property, descending: false }]))
  activeClientGroupingSort = { binding, property }
}
function setEnableGrouping(value: boolean | null | undefined) {
  const next = value ?? false
  if (typeof next !== 'boolean')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected boolean for property "enableGrouping" of Element sap.ui.table.Table#${getId()}`)
  const changed = enableGroupingValue.value !== next
  if (changed) {
    collapsedGroupKeys.value = new Set()
    collapsedGroupSelections.clear()
  }
  enableGroupingValue.value = next
  syncGroupByColumn()
  if (changed)
    emit('update:enableGrouping', next)
  return api
}
function setGroupBy(value: string | Ui5TableColumnDefinition | undefined) {
  const column = value == null ? undefined : resolveColumn(value)
  if (value != null && !column)
    throw new Error('Column has to be part of the columns aggregation!')
  const nextGroupBy = column?.property ?? null
  if (groupByValue.value === nextGroupBy) {
    syncClientGroupingSort()
    return api
  }
  const oldColumn = groupByValue.value ? resolveColumn(groupByValue.value) : undefined
  let defaultPrevented = false
  if (column && column !== oldColumn) {
    const event = {
      column,
      groupedColumns: [column.id ?? column.property],
      type: 'group' as const,
      get defaultPrevented() { return defaultPrevented },
      preventDefault() { defaultPrevented = true },
    }
    emitTableEvent('group', event)
    if (oldColumn)
      setColumnState(oldColumn, 'grouped', false)
    setColumnState(column, 'grouped', enableGroupingValue.value && !defaultPrevented)
  }
  else if (!column && oldColumn) {
    setColumnState(oldColumn, 'grouped', false)
  }
  groupByValue.value = nextGroupBy
  collapsedGroupKeys.value = new Set()
  collapsedGroupSelections.clear()
  emit('update:groupBy', groupByValue.value)
  return api
}
function setTitle(value: VNodeChild | null) {
  if (toRaw(titleValue.value) === toRaw(value))
    return api
  titleValue.value = value
  emit('update:title', value)
  return api
}
function setFooter(value: VNodeChild | null) {
  if (toRaw(footerValue.value) === toRaw(value))
    return api
  footerValue.value = value
  emit('update:footer', value)
  return api
}
function setToolbar(value: VNodeChild | null) {
  if (toRaw(toolbarValue.value) === toRaw(value))
    return api
  toolbarValue.value = value
  emit('update:toolbar', value)
  return api
}
function setExtension(value: VNodeChild | VNodeChild[] | null) {
  extensionValue.value = value == null ? [] : Array.isArray(value) ? [...value] : [value]
  emit('update:extension', [...extensionValue.value])
  return api
}
function getExtension() {
  return extensionValue.value.length ? [...extensionValue.value] : slots.extension ? slots.extension() : []
}
function addExtension(value: VNodeChild) {
  return setExtension([...extensionValue.value, value])
}
function insertExtension(value: VNodeChild, index: number) {
  const next = [...extensionValue.value]
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index))), 0, value)
  return setExtension(next)
}
function indexOfExtension(value: VNodeChild) {
  return extensionValue.value.indexOf(value)
}
function removeExtension(value: VNodeChild | number) {
  const index = typeof value === 'number' ? value : indexOfExtension(value)
  if (index < 0 || index >= extensionValue.value.length)
    return undefined
  const [removed] = extensionValue.value.slice(index, index + 1)
  setExtension([...extensionValue.value.slice(0, index), ...extensionValue.value.slice(index + 1)])
  return removed
}
function removeAllExtension() {
  const removed = [...extensionValue.value]
  setExtension([])
  return removed
}
function destroyExtension() {
  removeAllExtension()
  return api
}
function setNavigationMode(_value: Ui5TableNavigationMode) {
  navigationModeValue.value = 'Scrollbar'
  emit('update:navigationMode', 'Scrollbar')
  console.error(`The navigationMode property is deprecated and must not be used anymore. Your setting was defaulted to 'Scrollbar'`)
  return api
}
function setNavigationModeProperty(value: unknown) {
  const next = value ?? 'Scrollbar'
  if (next !== 'Scrollbar' && next !== 'Paginator')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected sap.ui.table.NavigationMode for property "navigationMode" of Element sap.ui.table.Table#${getId()}`)
  navigationModeValue.value = next
  emit('update:navigationMode', next)
  return api
}
function setThreshold(value: number | null | undefined) {
  const next = value ?? 100
  if (typeof next !== 'number' || (!Number.isNaN(next) && !Number.isInteger(next)))
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected int for property "threshold" of Element sap.ui.table.Table#${getId()}`)
  if (Object.is(thresholdValue.value, next))
    return api
  thresholdValue.value = next
  emit('update:threshold', next)
  return api
}
function setScrollThreshold(value: number | null | undefined) {
  const next = value ?? -1
  if (typeof next !== 'number' || (!Number.isNaN(next) && !Number.isInteger(next)))
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected int for property "scrollThreshold" of Element sap.ui.table.Table#${getId()}`)
  if (Object.is(scrollThresholdValue.value, next))
    return api
  scrollThresholdValue.value = next
  emit('update:scrollThreshold', next)
  return api
}
function setTooltipParent(value: unknown, parent: unknown) {
  if (!value || typeof value !== 'object')
    return
  const setParent = (value as { setParent?: unknown }).setParent
  if (typeof setParent === 'function')
    setParent.call(value, parent)
}
function updateTooltip(value: Ui5ElementTooltip | undefined) {
  const previous = tooltipValue.value
  const next = value == null ? undefined : typeof value === 'object' ? toRaw(value) : value
  if (previous !== next) {
    setTooltipParent(previous, null)
    setTooltipParent(next, api)
  }
  tooltipValue.value = next
}
function setTooltip(value: Ui5ElementTooltip) {
  warnUnsupportedTableTooltip()
  updateTooltip(value)
  emit('update:tooltip', value)
  return api
}
function warnUnsupportedTableTooltip() {
  console.warn('The aggregation tooltip is not supported for sap.ui.table.Table')
}
function setVisibleRowCount(value: number | null | undefined) {
  // OpenUI5 rejects manual changes in the legacy Auto mode. A modern rowMode
  // stores the deprecated property without changing the rowMode's own count.
  if (visibleRowCountModeValue.value === 'Auto') {
    console.error('VisibleRowCount will be ignored since VisibleRowCountMode is set to Auto')
    return api
  }
  if (value != null && !isFinite(value))
    return api
  const next = value ?? 10
  const fixedRowsCount = fixedRowCountValue.value + fixedBottomRowCountValue.value
  if (fixedRowsCount > 0 && Number(value) <= fixedRowsCount) {
    console.error(`Table: ${getId()} visibleRowCount('${String(value)}') must be bigger than number of fixed rows('${fixedRowsCount}')`)
    return api
  }
  if (typeof next !== 'number' || !Number.isInteger(next))
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected int for property "visibleRowCount" of Element sap.ui.table.Table#${getId()}`)
  const changed = (visibleRowCountOverride.value ?? localProps.visibleRowCount) !== next
  if (rowModeValue.value) {
    // OpenUI5 retains the deprecated property but a RowMode aggregation or
    // owns the displayed count.
    console.warn('If the "rowMode" aggregation is set, setting the "visibleRowCount" has no effect')
    if (changed) {
      localProps.visibleRowCount = next
      emit('update:visibleRowCount', next)
    }
    return api
  }
  if (changed) {
    visibleRowCountOverride.value = next
    emit('update:visibleRowCount', next)
  }
  setFirstVisibleRow(firstVisibleRow.value)
  return api
}
function setVisibleRowCountMode(value: Ui5TableVisibleRowCountMode | null | undefined) {
  const next = value ?? 'Fixed'
  if (rowModeValue.value) {
    console.warn('If the "rowMode" aggregation is set, setting the "visibleRowCountMode" has no effect')
    if (next !== 'Fixed' && next !== 'Auto' && next !== 'Interactive')
      throw new Error(`"${String(next)}" is of type ${typeof next}, expected sap.ui.table.VisibleRowCountMode for property "visibleRowCountMode" of Element sap.ui.table.Table#${getId()}`)
    if (visibleRowCountModeValue.value === next)
      return api
    visibleRowCountModeValue.value = next
    emit('update:visibleRowCountMode', next)
    return api
  }
  if (next !== 'Fixed' && next !== 'Auto' && next !== 'Interactive')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected sap.ui.table.VisibleRowCountMode for property "visibleRowCountMode" of Element sap.ui.table.Table#${getId()}`)
  if (visibleRowCountModeValue.value === next)
    return api
  visibleRowCountModeValue.value = next
  recalculateAutoRowCount()
  emit('update:visibleRowCountMode', next)
  setFirstVisibleRow(firstVisibleRow.value)
  void nextTick(refreshInteractiveMaxRowCount)
  return api
}
function setMinAutoRowCount(value: unknown) {
  let nextValue = value
  if (Number.parseInt(String(value), 10) < 1) {
    console.error('The minAutoRowCount property must be greater than 0. The value has been set to 1.')
    nextValue = 1
  }
  if (rowModeValue.value) {
    console.warn('If the "rowMode" aggregation is set, setting the "minAutoRowCount" has no effect')
    nextValue ??= 5
    if (typeof nextValue !== 'number' || !Number.isInteger(nextValue))
      throw new Error(`"${String(nextValue)}" is of type ${typeof nextValue}, expected int for property "minAutoRowCount" of Element sap.ui.table.Table#${getId()}`)
    if (Object.is(minAutoRowCountValue.value, nextValue))
      return api
    minAutoRowCountValue.value = nextValue
    emit('update:minAutoRowCount', nextValue)
    return api
  }
  nextValue ??= 5
  if (typeof nextValue !== 'number' || !Number.isInteger(nextValue))
    throw new Error(`"${String(nextValue)}" is of type ${typeof nextValue}, expected int for property "minAutoRowCount" of Element sap.ui.table.Table#${getId()}`)
  if (Object.is(minAutoRowCountValue.value, nextValue))
    return api
  minAutoRowCountValue.value = nextValue
  recalculateAutoRowCount()
  emit('update:minAutoRowCount', nextValue)
  return api
}
function setFixedColumnCount(value: number | null | undefined) {
  const next = validateManagedTablePropertyValue('fixedColumnCount', value) as number
  if (fixedColumnCountValue.value !== next) {
    fixedColumnCountValue.value = next
    emit('update:fixedColumnCount', next)
  }
  return api
}
function legacyVisibleRowCountForValidation() {
  return rowModeValue.value
    ? Math.trunc(localProps.visibleRowCount)
    : visibleRowCount.value
}
function setLegacyFixedRowCount(value: number, position: 'top' | 'bottom') {
  const parsed = Number.parseInt(String(value), 10)
  if (!Number.isFinite(parsed) || parsed < 0) {
    console.error(position === 'bottom'
      ? 'Number of fixed bottom rows must be greater or equal 0'
      : 'Number of fixed rows must be greater or equal 0')
    return api
  }

  const otherFixedRowCount = position === 'top' ? fixedBottomRowCountValue.value : fixedRowCountValue.value
  const combinedFixedRowCount = value + otherFixedRowCount
  const rowCount = legacyVisibleRowCountForValidation()
  if (combinedFixedRowCount >= rowCount) {
    console.error(`Table '${getId()}' fixed rows('${combinedFixedRowCount}') must be smaller than numberOfVisibleRows('${rowCount}')`)
    return api
  }

  if (rowModeValue.value) {
    const propertyName = position === 'top' ? 'fixedRowCount' : 'iFixedBottomRowCount'
    console.warn(`If the "rowMode" aggregation is set, setting the "${propertyName}" has no effect`)
  }

  const propertyName = position === 'top' ? 'fixedRowCount' : 'fixedBottomRowCount'
  const next = validateManagedTablePropertyValue(propertyName, value) as number

  if (position === 'top') {
    if (fixedRowCountValue.value !== next) {
      fixedRowCountValue.value = next
      emit('update:fixedRowCount', next)
    }
  }
  else {
    if (fixedBottomRowCountValue.value !== next) {
      fixedBottomRowCountValue.value = next
      emit('update:fixedBottomRowCount', next)
    }
  }
  if (!rowModeValue.value)
    setFirstVisibleRow(firstVisibleRow.value)
  return api
}
function setFixedRowCount(value: number) {
  return setLegacyFixedRowCount(value, 'top')
}
function setFixedBottomRowCount(value: number) {
  return setLegacyFixedRowCount(value, 'bottom')
}
function setNoData(value: VNodeChild | null) {
  if (toRaw(noDataValue.value) === toRaw(value))
    return api
  noDataValue.value = value
  emit('update:noData', value)
  return api
}
function setVisible(value: boolean | null | undefined) {
  const next = value ?? true
  if (typeof next !== 'boolean')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected boolean for property "visible" of Element sap.ui.table.Table#${getId()}`)
  visibleValue.value = next
  emit('update:visible', next)
  return api
}
function setBlocked(value: boolean) {
  blockedValue.value = value
  emit('update:blocked', value)
  return api
}
function setFieldGroupIds(value: string[]) {
  const next = [...(value ?? [])]
  fieldGroupIdsValue.value = next
  emit('update:fieldGroupIds', [...next])
  return api
}
function getFieldGroupIds() {
  return [...fieldGroupIdsValue.value]
}
function checkFieldGroupIds(value?: string | string[]) {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (Array.isArray(expected))
    return expected.every(group => fieldGroupIdsValue.value.includes(group))
  return fieldGroupIdsValue.value.length > 0
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  const ids = [...fieldGroupIds]
  emit('validateFieldGroup', ids)
}
function onTableFocusout(event: FocusEvent) {
  const target = event.relatedTarget
  if (target instanceof Node && rootElement.value?.contains(target))
    return
  const targetElement = target instanceof Element ? target.closest<HTMLElement>('[data-ui5-field-group-ids]') : null
  const targetGroups = targetElement?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = fieldGroupIdsValue.value.filter(group => !targetGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}
function getControlsByFieldGroupId(value?: string | string[]): Ui5FieldGroupControlHandle[] {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  const descendants = rootElement.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    const checkFieldGroupIds = (groups?: string | string[]) => {
      const expectedGroups = typeof groups === 'string' ? (groups ? groups.split(',') : []) : groups
      if (Array.isArray(expectedGroups))
        return expectedGroups.every(group => getFieldGroupIds().includes(group))
      return getFieldGroupIds().length > 0
    }
    if (!checkFieldGroupIds(expected))
      return []
    return [{ getId: () => element.id, getDomRef: () => element, getFieldGroupIds, checkFieldGroupIds }]
  })
}
function setShowOverlay(value: boolean | null | undefined) {
  const next = value ?? false
  if (typeof next !== 'boolean')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected boolean for property "showOverlay" of Element sap.ui.table.Table#${getId()}`)
  if (showOverlayValue.value === next)
    return api
  showOverlayValue.value = next
  emit('update:showOverlay', next)
  return api
}
function setEnableBusyIndicator(value: boolean | null | undefined) {
  const next = value ?? false
  if (typeof next !== 'boolean')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected boolean for property "enableBusyIndicator" of Element sap.ui.table.Table#${getId()}`)
  enableBusyIndicatorValue.value = next
  if (!next)
    disableBusyIndicator()
  else
    setAutomaticBusyForCurrentBinding()
  emit('update:enableBusyIndicator', next)
  return api
}
function disableBusyIndicator() {
  if (contextRequestHideTimeout) {
    clearTimeout(contextRequestHideTimeout)
    contextRequestHideTimeout = undefined
  }
  automaticBusyValue.value = false
  setBusy(false)
}
function setBusyIndicatorDelay(value: number) {
  const next = Number(value)
  if (!Number.isFinite(next))
    return api
  busyIndicatorDelayValue.value = Math.trunc(next)
  emit('update:busyIndicatorDelay', busyIndicatorDelayValue.value)
  return api
}
function setBusyIndicatorSize(value: Ui5BusyIndicatorSize | null | undefined) {
  const next = value ?? 'Medium'
  if (next !== 'Auto' && next !== 'Small' && next !== 'Medium' && next !== 'Large' && next !== 'Section')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected sap.ui.core.BusyIndicatorSize for property "busyIndicatorSize" of Element sap.ui.table.Table#${getId()}`)
  busyIndicatorSizeValue.value = next
  emit('update:busyIndicatorSize', next)
  return api
}
function setRowActionCount(value: unknown) {
  let next = typeof value === 'number' ? Math.max(0, Math.min(value, 3)) : value ?? 0
  next ??= localProps.rowActionCount
  if (typeof next !== 'number' || !Number.isInteger(next))
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected int for property "rowActionCount" of Element sap.ui.table.Table#${getId()}`)
  rowActionCountValue.value = next
  emit('update:rowActionCount', next)
  return api
}
function normalizeTableRowMode(value: Ui5TableRowMode | Ui5TableRowModeType | null | undefined): Ui5TableRowMode | null {
  if (value == null)
    return null
  const candidate = typeof value === 'string' ? { type: value } : value
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate))
    throw new Error(`Aggregation "rowMode" of Element sap.ui.table.Table#${getId()} expects a row mode configuration`)

  const rowMode = candidate as Ui5TableRowMode
  const type = rowMode.type
  if (type !== 'Fixed' && type !== 'Auto' && type !== 'Interactive')
    throw new Error(`"${String(type)}" is of type ${typeof type}, expected sap.ui.table.rowmodes.Type for aggregation "rowMode" of Element sap.ui.table.Table#${getId()}`)

  const commonProperties = ['fixedTopRowCount', 'fixedBottomRowCount', 'rowContentHeight']
  const modeProperties = type === 'Fixed'
    ? ['rowCount', 'hideEmptyRows']
    : type === 'Auto'
      ? ['minRowCount', 'maxRowCount', 'hideEmptyRows']
      : ['rowCount', 'minRowCount', 'maxRowCount']
  const allowedProperties = new Set(['type', ...commonProperties, ...modeProperties])
  for (const name of Object.keys(rowMode)) {
    if (!allowedProperties.has(name))
      throw new Error(`Property "${name}" is not supported by sap.ui.table.rowmodes.${type}.`)
  }

  const integerProperties = [...commonProperties, ...modeProperties].filter(name => name !== 'hideEmptyRows')

  for (const name of integerProperties) {
    const propertyValue = (rowMode as unknown as Record<string, unknown>)[name]
    if (propertyValue == null)
      continue
    if (typeof propertyValue !== 'number' || (!Number.isNaN(propertyValue) && Math.floor(propertyValue) !== propertyValue))
      throw new Error(`"${String(propertyValue)}" is of type ${typeof propertyValue}, expected int for property "${name}" of Element sap.ui.table.Table#${getId()}`)
  }

  const hideEmptyRows = 'hideEmptyRows' in rowMode ? rowMode.hideEmptyRows : undefined
  if (hideEmptyRows != null && typeof hideEmptyRows !== 'boolean')
    throw new Error(`"${String(hideEmptyRows)}" is of type ${typeof hideEmptyRows}, expected boolean for property "hideEmptyRows" of Element sap.ui.table.Table#${getId()}`)

  return rowMode
}
function setRowMode(value: Ui5TableRowMode | Ui5TableRowModeType | null) {
  const next = value == null ? null : typeof value === 'object' ? toRaw(value) : value
  if (toRaw(rowModeAggregationValue.value) === next)
    return api
  const normalized = normalizeTableRowMode(next)
  setDependentParent(rowModeAggregationValue.value, null)
  rowModeAggregationValue.value = next
  setDependentParent(next, api)
  rowModeValue.value = normalized
  visibleRowCountOverride.value = null
  interactiveRowCountOverride.value = null
  recalculateAutoRowCount()
  emit('update:rowMode', next)
  setFirstVisibleRow(firstVisibleRow.value)
  return api
}
function destroyRowMode() {
  const rowMode = rowModeAggregationValue.value
  setRowMode(null)
  destroyTableAggregationChild(rowMode)
  return api
}
function setBusy(value: boolean | null | undefined) {
  const next = value ?? false
  if (typeof next !== 'boolean')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected boolean for property "busy" of Element sap.ui.table.Table#${getId()}`)
  if (busyValue.value === next)
    return api
  busyValue.value = next
  reportBusyStateChange(effectiveBusyValue.value)
  emit('update:busy', next)
  return api
}
function setCreationRow(value: VNodeChild | null) {
  if (toRaw(creationRowValue.value) === toRaw(value))
    return api
  creationRowValue.value = value
  emit('update:creationRow', value)
  return api
}
function getCreationRow() {
  return creationRowValue.value ?? (slots.creationRow ? slots.creationRow() : null)
}
function destroyCreationRow() {
  return setCreationRow(null)
}
function setRowActionTemplate(value: Ui5TableRowActionTemplate | null) {
  if (rowActionTemplateValue.value === value)
    return api
  rowActionTemplateValue.value = value
  emit('update:rowActionTemplate', value)
  return api
}
function setRowSettingsTemplate(value: Ui5TableRowSettingsTemplate | null) {
  if (rowSettingsTemplateValue.value === value)
    return api
  rowSettingsTemplateValue.value = value
  emit('update:rowSettingsTemplate', value)
  return api
}
function getRowActionTemplate() {
  return rowActionTemplateValue.value
}
function getRowSettingsTemplate() {
  return rowSettingsTemplateValue.value
}
function destroyRowActionTemplate() {
  return setRowActionTemplate(null)
}
function destroyRowSettingsTemplate() {
  return setRowSettingsTemplate(null)
}
function rowTemplateContext(entry: DisplayRow): Ui5TableRowSlotContext {
  return { row: entry.row, index: entry.index, bindingContext: contextForIndex(entry.index) }
}
function computeRowSettings(entry: DisplayRow) {
  return entry.empty || entry.groupHeader || entry.summary ? undefined : rowSettingsTemplateValue.value?.(rowTemplateContext(entry))
}
// The row settings template is user code that builds a binding context per call. Rendering reads
// the settings several times per row and per cell, so resolve them once per rendered row in a
// computed (which also tracks whatever the template reads, so row state still updates).
const renderedRowSettings = computed(() => {
  const settingsByEntry = new Map<DisplayRow, { settings: ReturnType<typeof computeRowSettings>, descriptionIds: string | undefined }>()
  if (!rowSettingsTemplateValue.value)
    return settingsByEntry
  for (const entry of visibleRows.value) {
    const settings = computeRowSettings(entry)
    const ids: string[] = []
    if (rowSettingsHighlightTextFor(settings))
      ids.push(rowHighlightTextId(entry))
    if (settings?.navigated === true)
      ids.push(rowNavigatedTextId.value)
    settingsByEntry.set(entry, { settings, descriptionIds: ids.length ? ids.join(' ') : undefined })
  }
  return settingsByEntry
})
function rowSettings(entry: DisplayRow) {
  const rendered = renderedRowSettings.value.get(entry)
  return rendered ? rendered.settings : computeRowSettings(entry)
}
function rowSettingsClass(entry: DisplayRow) {
  return rowSettings(entry)?.class
}
function rowSettingsHighlight(entry: DisplayRow) {
  return rowSettings(entry)?.highlight || 'None'
}
function rowSettingsNavigated(entry: DisplayRow) {
  return rowSettings(entry)?.navigated === true
}
function rowSettingsHighlightText(entry: DisplayRow) {
  return rowSettingsHighlightTextFor(rowSettings(entry))
}
function rowSettingsHighlightTextFor(settings: ReturnType<typeof computeRowSettings>) {
  if (!settings || settings.highlight === 'None')
    return ''
  if (settings.highlightText)
    return settings.highlightText
  const messageKeyByHighlight: Record<string, keyof typeof gridTableMessages.value> = {
    Information: 'TBL_ROW_STATE_INFORMATION',
    Error: 'TBL_ROW_STATE_ERROR',
    Warning: 'TBL_ROW_STATE_WARNING',
    Success: 'TBL_ROW_STATE_SUCCESS',
  }
  const messageKey = messageKeyByHighlight[settings.highlight || 'None']
  return messageKey ? gridTableMessages.value[messageKey] : ''
}
function rowHighlightTextId(entry: DisplayRow) {
  return `${rowSettingsAccessibleId.value}-row-${entry.index}-highlighttext`
}
function rowSettingsDescriptionIds(entry: DisplayRow) {
  const rendered = renderedRowSettings.value.get(entry)
  if (rendered)
    return rendered.descriptionIds
  const ids: string[] = []
  if (rowSettingsHighlightText(entry))
    ids.push(rowHighlightTextId(entry))
  if (rowSettingsNavigated(entry))
    ids.push(rowNavigatedTextId.value)
  return ids.length ? ids.join(' ') : undefined
}
function rowPositionClasses(entry: DisplayRow) {
  const { count, fixedTop, fixedBottom } = standardizedRowCounts.value
  const renderedBottomIndex = verticalScrollbarRequired.value ? count - fixedBottom : visibleRows.value.length - fixedBottom
  return {
    sapUiTableFirstRow: entry.slotIndex === 0,
    sapUiTableLastRow: entry.slotIndex === visibleRows.value.length - 1,
    sapUiTableRowLastFixedTop: fixedTop > 0 && entry.slotIndex === fixedTop - 1,
    sapUiTableRowFirstScrollable: fixedTop > 0 && entry.slotIndex === fixedTop,
    sapUiTableRowFirstFixedBottom: fixedBottom > 0 && entry.slotIndex === renderedBottomIndex,
    sapUiTableRowLastScrollable: fixedBottom > 0 && entry.slotIndex === renderedBottomIndex - 1,
  }
}
function getTitle() {
  return titleValue.value
}
function getFooter() {
  return footerValue.value
}
function getToolbar() {
  return toolbarValue.value ?? (slots.toolbar ? slots.toolbar() : null)
}
function getNoData() {
  return noDataValue.value
}
function destroyTitle() {
  return setTitle(null)
}
function destroyFooter() {
  return setFooter(null)
}
function destroyToolbar() {
  return setToolbar(null)
}
function destroyNoData() {
  return setNoData(null)
}
function destroyContextMenu() {
  const menu = getContextMenu()
  setContextMenu(null)
  destroyTableAggregationChild(menu)
  return api
}
function setGroupHeaderRowContextMenu(value: Ui5TableContextMenu | null) {
  const next = updateContextMenuAggregation(groupHeaderRowContextMenuValue.value, value)
  if (toRaw(groupHeaderRowContextMenuValue.value) === next)
    return api
  groupHeaderRowContextMenuValue.value = next
  emit('update:groupHeaderRowContextMenu', next)
  return api
}
function getGroupHeaderRowContextMenu() {
  return groupHeaderRowContextMenuValue.value
}
function destroyGroupHeaderRowContextMenu() {
  const menu = getGroupHeaderRowContextMenu()
  setGroupHeaderRowContextMenu(null)
  destroyTableAggregationChild(menu)
  return api
}
function getVisibleRowCount() {
  if (!rowModeValue.value && (visibleRowCountModeValue.value === 'Auto' || visibleRowCountModeValue.value === 'Interactive'))
    return visibleRowCount.value
  return visibleRowCountOverride.value ?? localProps.visibleRowCount
}
function getRowMode() {
  return rowModeAggregationValue.value
}
function getGroupBy() {
  return groupByValue.value
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')?.binding
}
function bindObject(bindingInfo: Ui5BindingInput) {
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  let modelName = info.model ?? ''
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        modelName = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path)
    throw new TypeError('An object binding requires a path.')

  info.model = modelName || undefined

  const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
    version?: string
    bindContext?: (path: string, contextOrParameters?: unknown, parametersOrParentContext?: unknown) => Ui5BindingHandle
    bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    getObject?: (path?: string) => unknown
    getProperty?: (path: string) => unknown
  }) | undefined
  const previous = objectBindings.get(modelName)
  const parentContext = previous?.parentContext ?? modelContext.getBindingContext(modelName) ?? undefined
  const nativeParentContext = (parentContext as Ui5ModelBindingContext & { getBoundContext?: () => unknown } | undefined)?.getBoundContext?.() ?? parentContext
  previous?.binding?.detachChange?.(previous.onChange)
  previous?.binding?.destroy?.()
  if (!model) {
    objectBindings.set(modelName, { info, parentContext, onChange: () => {} })
    return api
  }

  let nativeBinding: Ui5BindingHandle | undefined
  if (model?.version === '2.0' || model?.version === '4.0') {
    nativeBinding = model.bindContext?.(info.path, info.parameters ?? {}, nativeParentContext)
  }
  else {
    nativeBinding = model?.bindContext?.(info.path, nativeParentContext, info.parameters)
      ?? model?.bindObject?.(info.path, nativeParentContext, info.parameters)
  }
  const resolvedPath = info.path.startsWith('/')
    ? info.path
    : `${parentContext?.getPath().replace(/\/$/, '') ?? ''}/${info.path.replace(/^\//, '')}`
  const getNativeContext = () => nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined
  const context: Ui5ModelBindingContext = {
    getPath: () => getNativeContext()?.getPath?.() ?? resolvedPath,
    getObject: (relativePath = '') => {
      const nativeContext = getNativeContext() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
      if (nativeContext?.getObject)
        return nativeContext.getObject(relativePath)
      if (nativeBinding?.getObject)
        return nativeBinding.getObject(relativePath)
      const fullPath = relativePath ? `${resolvedPath.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : resolvedPath
      return model?.getProperty?.(fullPath) ?? model?.getObject?.(fullPath)
    },
    getProperty: (relativePath: string) => {
      const nativeContext = getNativeContext() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
      if (nativeContext?.getProperty)
        return nativeContext.getProperty(relativePath)
      return context.getObject?.(relativePath)
    },
  }
  const binding: Ui5BindingHandle = nativeBinding ?? {
    getPath: () => resolvedPath,
    getBoundContext: () => context,
    getObject: relativePath => context.getObject?.(relativePath),
    getValue: () => context.getObject?.(),
    destroy: () => undefined,
  }
  const onChange = () => {
    modelContext.setBindingContext(context, modelName)
    propagateBindingContextToChildren(context, modelName)
  }
  binding.attachChange?.(onChange)
  objectBindings.set(modelName, { info, parentContext, binding, context, onChange })
  onChange()
  return api
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const objectBinding = objectBindings.get(key)
  objectBinding?.binding?.detachChange?.(objectBinding.onChange)
  objectBinding?.binding?.destroy?.()
  objectBindings.delete(key)
  modelContext.setBindingContext(undefined, key)
  propagateBindingContextToChildren(modelContext.getBindingContext(key), key)
  return api
}
function bindContext(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindContext(modelName?: string) {
  return unbindObject(modelName)
}
function getElementBinding(modelName?: string) {
  return getObjectBinding(modelName)
}
function bindElement(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindElement(modelName?: string) {
  return unbindObject(modelName)
}
function normalizeTableBindingInfo(bindingInput: Ui5BindingInput) {
  const info: Ui5BindingInfo = typeof bindingInput === 'string' ? { path: bindingInput } : { ...bindingInput }
  let modelName = info.model ?? ''
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        modelName = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  info.model = modelName || undefined
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  return { info, modelName }
}
function disposeTablePropertyBinding(binding: GridTablePropertyBinding) {
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
  delete binding.info.binding
}
function bindProperty(name: string, bindingInput: Ui5BindingInput) {
  if (!ui5GridTableMetadata.getAllProperties()[name])
    throw new Error(`Property "${name}" does not exist in ${api}`)
  const { info, modelName } = normalizeTableBindingInfo(bindingInput)
  unbindProperty(name, true)
  const active: GridTablePropertyBinding = { info, modelName, onChange: () => {} }
  const bindToModel = () => {
    active.binding?.detachChange?.(active.onChange)
    active.binding?.destroy?.()
    active.binding = undefined
    delete info.binding
    const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
      bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      getProperty?: (path: string, context?: unknown) => unknown
      getObject?: (path?: string, context?: unknown) => unknown
    }) | undefined
    if (info.path && !model)
      return
    if (info.path && model) {
      const context = modelContext.getBindingContext(modelName) as (Ui5ModelBindingContext & { getBoundContext?: () => unknown }) | undefined
      const parameters: Record<string, unknown> = { ...info.parameters }
      if (info.mode !== undefined)
        parameters.mode = info.mode
      if (info.type !== undefined)
        parameters.type = info.type
      if (info.internalType !== undefined)
        parameters.internalType = info.internalType
      if (info.formatter !== undefined)
        parameters.formatter = info.formatter.bind(api)
      active.binding = model.bindProperty?.(info.path, context?.getBoundContext?.() ?? context, Object.keys(parameters).length ? parameters : undefined)
      info.binding = active.binding
      active.binding?.attachChange?.(active.onChange)
    }
    active.onChange()
  }
  active.onChange = () => {
    if (propertyBindings.get(name) !== active)
      return
    const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
      getProperty?: (path: string, context?: unknown) => unknown
      getObject?: (path?: string, context?: unknown) => unknown
    }) | undefined
    const context = modelContext.getBindingContext(modelName)
    let value = active.binding?.getExternalValue?.()
    if (value === undefined)
      value = active.binding?.getValue?.()
    if (value === undefined && info.path) {
      value = model?.getProperty?.(info.path, context)
        ?? model?.getObject?.(info.path, context)
    }
    if (value === undefined && Object.hasOwn(info, 'value'))
      value = info.value
    const formatter = active.binding?.getExternalValue && active.binding.getFormatter?.() ? undefined : info.formatter
    try {
      const formatted = formatter ? formatter.call(api, value) : value
      const apply = (next: unknown) => {
        if (propertyBindings.get(name) === active) {
          active.isUpdating = true
          try {
            setProperty(name, next)
          }
          finally {
            active.isUpdating = false
          }
        }
      }
      if (formatted && typeof (formatted as PromiseLike<unknown>).then === 'function')
        void Promise.resolve(formatted).then(apply)
      else
        apply(formatted)
    }
    catch (error) {
      console.error(`ManagedObject: Formatter for property "${name}" of ${api} failed.`, error)
    }
  }
  propertyBindings.set(name, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), bindToModel, { flush: 'sync' })
  bindToModel()
  return api
}
function unbindProperty(name: string, suppressReset = false) {
  if (!ui5GridTableMetadata.getAllProperties()[name])
    throw new Error(`Property "${name}" does not exist in ${api}`)
  const active = propertyBindings.get(name)
  if (!active)
    return api
  disposeTablePropertyBinding(active)
  propertyBindings.delete(name)
  if (!suppressReset)
    setProperty(name, ui5GridTableMetadata.getProperty(name)?.defaultValue)
  return api
}
function getBinding(name: string | null = 'rows') {
  name ??= 'rows'
  const aggregationBinding = aggregationBindings.get(name)
  if (aggregationBinding)
    return aggregationBinding.binding
  if (propertyBindings.has(name))
    return propertyBindings.get(name)?.binding
  if (name === 'rows' && unboundAggregations.has(name))
    return undefined
  if (name === 'rows')
    return bindingValue.value ?? clientBinding
  if (name === 'columns')
    return columnBindingValue.value ?? undefined
  return undefined
}
function getBindingInfo(name: string) {
  const aggregationBinding = aggregationBindings.get(name)
  if (aggregationBinding)
    return aggregationBinding.info
  const propertyBinding = propertyBindings.get(name)
  if (propertyBinding)
    return propertyBinding.info
  if (name === 'rows') {
    if (unboundAggregations.has(name))
      return undefined
    const modelSeparatorIndex = localProps.rowsPath.indexOf('>')
    const modelName = modelSeparatorIndex > 0 ? localProps.rowsPath.slice(0, modelSeparatorIndex) : undefined
    const configuredPath = modelSeparatorIndex > 0 ? localProps.rowsPath.slice(modelSeparatorIndex + 1) : localProps.rowsPath
    const model = modelContext.getModel(modelName)
    const hasExternalBinding = bindingValue.value !== undefined
    const binding = hasExternalBinding || model ? getBinding('rows') : undefined
    if (!binding && !model)
      return undefined
    return {
      path: bindingValue.value?.getPath?.() ?? configuredPath,
      ...(binding ? { binding } : {}),
      ...(modelName ? { model: modelName } : {}),
    }
  }
  if (name === 'columns' && columnBindingValue.value) {
    const binding = getBinding('columns')
    if (!binding)
      return undefined
    const path = binding.getPath?.()
    return path == null ? undefined : { path, binding }
  }
  return undefined
}
function isBound(name: string) {
  return getBindingInfo(name) !== undefined
}
function getBindingPath(name: string) {
  return getBindingInfo(name)?.path
}
function getModel(modelName?: string) {
  return modelContext.getModel(modelName)
}
function applyModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const previousModel = modelContext.getModel(modelName)
  modelContext.setModel(model, modelName)
  propagateModelToChildren(model, modelName)
  const objectBinding = objectBindings.get(key)
  if (objectBinding && previousModel !== modelContext.getModel(modelName)) {
    const { info } = objectBinding
    unbindObject(key)
    bindObject(info)
  }
}
function setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  applyModel(model, modelName)

  return api
}
function hasModel(modelName?: string) {
  return modelContext.hasModel(modelName)
}
function getBindingContext(modelName?: string) {
  return modelContext.getBindingContext(modelName)
}
function getBindingContextPath(modelName?: string) {
  return modelContext.getBindingContext(modelName)?.getPath()
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const currentBinding = objectBindings.get(key)
  if (currentBinding && currentBinding.context !== context)
    unbindObject(key)
  modelContext.setBindingContext(context, modelName)
  propagateBindingContextToChildren(context, modelName)

  return api
}
function getContextByIndex(index: number): Ui5ModelBindingContext | null {
  requestContextForIndex(index)
  return contextForIndex(index) ?? null
}
function getSortedColumns() {
  return sortCriteria.value.map((item) => {
    return registeredColumnList.value.find(column => column.id === item.column.id) ?? item.column
  })
}
function getColumns() {
  return [...orderedColumnList.value]
}
const rowAdapterCache = new Map<number, {
  getIndex: () => number
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null
  getCells: () => HTMLElement[]
  getDomRef: () => HTMLTableRowElement | null
  getTable: () => Ui5GridTablePublicApi | null
  getId: () => string
}>()
function getRowAdapterId(index: number) {
  return `${getId() ?? `ui5-grid-table-${componentInstance?.uid ?? 0}`}-rows-row${index}`
}
function getRowAdapter(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= visibleRows.value.length)
    return undefined
  const existing = rowAdapterCache.get(index)
  if (existing)
    return existing
  const adapter = {
    getIndex: () => {
      const entry = visibleRows.value[index]
      if (!entry)
        return -1
      if (!entry.empty)
        return entry.index
      const { count, fixedTop, fixedBottom } = standardizedRowCounts.value
      if (index < fixedTop)
        return index
      if (fixedBottom > 0 && index >= count - fixedBottom) {
        const totalRowCount = totalDataRowCount()
        return totalRowCount >= count ? totalRowCount - (count - index) : index
      }
      return firstVisibleRow.value + index
    },
    getBindingContext: (modelName?: string) => {
      const entry = visibleRows.value[index]
      if (!entry || entry.empty)
        return null
      const rowsModelSeparator = localProps.rowsPath.indexOf('>')
      const rowsModelName = rowsModelSeparator > 0 ? localProps.rowsPath.slice(0, rowsModelSeparator) : undefined
      if (modelName !== rowsModelName)
        return modelContext.getBindingContext(modelName) ?? null
      return contextForIndex(entry.index) ?? null
    },
    getCells: () => {
      const row = adapter.getDomRef()
      return row ? Array.from(row.querySelectorAll<HTMLElement>(':scope > td.sapUiTableDataCell')) : []
    },
    getDomRef: () => {
      if (index >= visibleRows.value.length || !rootElement.value)
        return null
      return rootElement.value.querySelectorAll<HTMLTableRowElement>('.sapUiTableCtrl tbody > tr.sapUiTableContentRow')[index] ?? null
    },
    getTable: () => index < visibleRows.value.length ? api : null,
    getId: () => getRowAdapterId(index),
  }
  rowAdapterCache.set(index, adapter)
  return adapter
}
function getRows() {
  for (const index of rowAdapterCache.keys()) {
    if (index >= visibleRows.value.length)
      rowAdapterCache.delete(index)
  }
  return visibleRows.value.map((_, index) => getRowAdapter(index)!)
}
function getDataRows() {
  return displayRows.value.filter(entry => !entry.groupHeader && !entry.summary).map(entry => entry.row)
}
function getColumn(index: number) {
  return orderedColumnList.value[index]
}
function indexOfColumn(columnRef: ColumnRef) {
  const column = resolveColumn(columnRef)
  if (!column)
    return -1
  const columns = orderedColumnList.value
  const exactIndex = orderedColumnIndexes.value.get(column)
  if (exactIndex !== undefined)
    return exactIndex
  if (column.id != null)
    return columns.findIndex(item => item.id === column.id)
  return columns.findIndex(item => item.property === column.property)
}
function getRow(index: number) {
  return getRowAdapter(index)
}
function getDataRow(index: number) {
  return getDataRows()[index]
}
function indexOfRow(row: ReturnType<typeof getRowAdapter>) {
  return getRows().indexOf(row as NonNullable<ReturnType<typeof getRowAdapter>>)
}
function indexOfDataRow(row: DataRow) {
  return getDataRows().indexOf(row)
}
function getCellControl(rowIndex: number, columnIndex: number, visibleColumnIndex = false): HTMLElement | null {
  const declaredColumn = visibleColumnIndex ? columns.value[columnIndex] : orderedColumnList.value[columnIndex]
  if (!declaredColumn || !rootElement.value)
    return null
  const declaredIndex = indexOfColumn(declaredColumn)
  const cell = getRowAdapter(rowIndex)?.getCells().find(candidate => Number(candidate.dataset.ui5ColumnIndex) === declaredIndex)
  return (cell?.firstElementChild as HTMLElement | null) ?? null
}
function getRowCount() {
  return displayRows.value.length
}
function getFirstVisibleRow() {
  return firstVisibleRow.value
}
function getSelectionMode() {
  return selectionMode.value
}
function getFocusInfo() {
  const root = rootElement.value
  const focusedElement = root?.querySelector<HTMLElement>(':focus')
  return focusedElement?.id ? { customId: focusedElement.id } : { id: tableDomId.value }
}
function applyFocusInfo(info?: Ui5TableFocusInfo & { id?: string, customId?: string }) {
  if (info?.customId) {
    rootElement.value?.ownerDocument.getElementById(info.customId)?.focus({ preventScroll: info.preventScroll })
  }
  else {
    focus(info)
  }
  return api
}
function focus(options?: Ui5TableFocusInfo) {
  getFocusDomRef(options)?.focus(options)
}
function setEnableColumnGrouping(value: boolean) {
  setEnableGrouping(value)
}
function autoResizeColumn(visibleColumnIndex: number): void {
  const column = columns.value[visibleColumnIndex]
  if (!column || column.resizable === false || !column.autoResizable)
    return
  autoResizeColumnDefinition(column)
}
function autoResizeColumnDefinition(column: Ui5TableColumnDefinition): void {
  const resolvedColumn = resolveColumn(column)
  if (!resolvedColumn)
    throw new Error('Column is not part of the table')
  const visibleColumnIndex = columns.value.indexOf(resolvedColumn)
  const columnIndex = indexOfColumn(resolvedColumn)
  const table = rootElement.value
  const cells = table?.querySelectorAll<HTMLElement>(`[data-ui5-column-index="${columnIndex}"]:not([colspan]):not(.sapUiTableHidden)`)
  if (visibleColumnIndex < 0 || !table || !cells?.length)
    throw new Error('Column is not rendered')

  const hiddenArea = document.createElement('div')
  hiddenArea.classList.add('sapUiTableHiddenSizeDetector', 'sapUiTableHeaderDataCell', 'sapUiTableDataCell')
  Object.assign(hiddenArea.style, {
    position: 'absolute',
    left: '-1000px',
    visibility: 'hidden',
    display: 'inline-block',
  })
  table.appendChild(hiddenArea)
  let measuredContentWidth = 0
  const fallbackContentWidths: number[] = []
  try {
    for (const cell of Array.from(cells)) {
      const content = cell.firstElementChild as HTMLElement | null
      if (!content)
        continue
      const clone = content.cloneNode(true) as HTMLElement
      clone.removeAttribute('id')
      hiddenArea.appendChild(clone)

      const cellInner = cell.querySelector<HTMLElement>('.sapUiTableCellInner')
      if (cellInner) {
        fallbackContentWidths.push(Math.max(
          cellInner.scrollWidth,
          ...Array.from(cellInner.querySelectorAll<HTMLElement>('*'), child => child.scrollWidth),
        ))
      }
    }
    measuredContentWidth = hiddenArea.getBoundingClientRect().width
  }
  finally {
    hiddenArea.remove()
  }
  const tableWidth = table.querySelector<HTMLElement>('.sapUiTableCnt')?.getBoundingClientRect().width ?? 0
  const minColumnWidth = getMinColumnWidth()
  // Browsers measure the cloned contents, matching OpenUI5. The scroll-width
  // fallback keeps the operation deterministic in DOM environments without layout.
  const measuredWidth = (measuredContentWidth || Math.max(0, ...fallbackContentWidths)) + 4
  const width = Math.round(Math.max(minColumnWidth, resolvedColumn.minWidth ?? 0, tableWidth > 0 ? Math.min(measuredWidth, tableWidth) : measuredWidth))
  const nextWidth = `${width}px`
  if (resolvedColumn.width === nextWidth)
    return
  if (!fireColumnResize(resolvedColumn, nextWidth))
    return
  setUi5TableColumnProperty(resolvedColumn, 'width', nextWidth)
}
function onColumnResizeDoubleClick(event: MouseEvent, column: Ui5TableColumnDefinition) {
  event.preventDefault()
  event.stopPropagation()
  if (column.autoResizable)
    autoResizeColumnDefinition(column)
}
function exportData(settings: { delimiter?: string, includeHidden?: boolean } = {}) {
  const delimiter = settings.delimiter ?? ','
  const exportColumns = registeredColumnList.value.filter(column => (settings.includeHidden || column.visible !== false) && column.sortProperty)
  const quote = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const csv = [
    exportColumns.map(column => quote(ui5TableLabelText(column.label))).join(delimiter),
    ...displayRows.value.map(({ row }) => exportColumns.map(column => quote(getPathValue(row, column.sortProperty || column.property))).join(delimiter)),
  ].join('\r\n')
  return { data: csv, mimeType: 'text/csv;charset=utf-8', columns: exportColumns, rows: displayRows.value.map(item => item.row) }
}
function setColumnVisible(columnRef: ColumnRef, visible: boolean) {
  const column = resolveColumn(columnRef)
  if (!column)
    return
  const event = {
    column,
    newVisible: visible,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('columnVisibility', event)
  if (event.defaultPrevented)
    return
  setColumnState(column, 'visible', visible)
}
function setColumnWidth(columnRef: ColumnRef, width: string) {
  const column = resolveColumn(columnRef)
  if (!column)
    return
  if (!fireColumnResize(column, width))
    return
  setUi5TableColumnProperty(column, 'width', width)
}
function fireColumnResize(column: Ui5TableColumnDefinition, width: string) {
  const event = {
    column,
    width,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('columnResize', event)
  return !event.defaultPrevented
}
function fireColumnFreeze(column: Ui5TableColumnDefinition) {
  const event = {
    column,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('columnFreeze', event)
  return !event.defaultPrevented
}
function freezeColumn(columnRef: ColumnRef) {
  const column = resolveColumn(columnRef)
  if (!column || !localProps.enableColumnFreeze)
    return
  if (!fireColumnFreeze(column))
    return
  setFixedColumnCount(Math.max(fixedColumnCountValue.value, indexOfColumn(column) + 1))
}
function customFilter(columnRef: ColumnRef, value: string) {
  const column = resolveColumn(columnRef)
  if (!column)
    return
  emitTableEvent('customFilter', { column, value })
  filter(column, value)
}
function moveColumn(columnRef: ColumnRef, newPos: number) {
  const column = resolveColumn(columnRef)
  if (!column || !localProps.enableColumnReordering)
    return
  const allColumns = [...orderedColumnList.value]
  const oldPos = allColumns.indexOf(column)
  if (oldPos < 0)
    return
  const targetPos = Math.max(0, Math.min(allColumns.length - 1, newPos))
  if (oldPos === targetPos || oldPos < computedFixedColumnCount.value || targetPos < computedFixedColumnCount.value
    || (treeRowState.value && (column === columns.value[0] || targetPos <= allColumns.indexOf(columns.value[0]!)))) {
    return
  }

  const spans = allColumns.flatMap((item, start) => Array.from({ length: headerRowCount.value }, (_, rowIndex) => ({
    start,
    end: start + headerSpanAt(item, rowIndex),
  })).filter(span => span.end > span.start + 1))
  if (maxHeaderSpan(column) > 1 || spans.some(({ start, end }) => oldPos >= start && oldPos < end))
    return

  const reducedColumns = allColumns.filter((_, index) => index !== oldPos)
  const reducedSpans = spans.map(({ start, end }) => ({
    start: oldPos < start ? start - 1 : start,
    end: oldPos < start ? end - 1 : end,
  }))
  const splitsHeaderSpan = reducedSpans.some(({ start, end }) => targetPos > start && targetPos < end)
  if (splitsHeaderSpan)
    return

  const event: Ui5TableColumnMoveEvent = {
    column,
    newPos: targetPos,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('columnMove', event)
  if (event.defaultPrevented)
    return

  reducedColumns.splice(targetPos, 0, column)
  columnOrder.value = reducedColumns.map(columnOrderToken)
}
function moveColumnByKeyboard(column: Ui5TableColumnDefinition, direction: -1 | 1) {
  if (!localProps.enableColumnReordering)
    return

  const columnIndex = orderedColumnList.value.indexOf(column)
  const visibleIndex = columns.value.indexOf(column)
  const targetColumn = columns.value[visibleIndex + direction]
  const targetIndex = targetColumn ? orderedColumnList.value.indexOf(targetColumn) : -1
  if (columnIndex < computedFixedColumnCount.value || targetIndex < computedFixedColumnCount.value || targetIndex < 0)
    return

  moveColumn(column, targetIndex)
}
// Shallow on purpose: only `moved` (guide visibility) drives rendering. The pointer position
// changes on every pointermove and is written straight to the guide element instead, so a
// column drag does not re-render the whole table.
const resizingColumn = shallowRef<{
  column: Ui5TableColumnDefinition
  pointerId: number
  startX: number
  startWidth: number
  currentX: number
  containerLeft: number
  moved: boolean
} | null>(null)
const resizeIndicatorElement = ref<HTMLElement | null>(null)
function applyResizeIndicatorPosition() {
  const resizing = resizingColumn.value
  if (resizing && resizeIndicatorElement.value)
    resizeIndicatorElement.value.style.left = `${resizing.currentX - resizing.containerLeft}px`
}
function onResizePointerDown(event: PointerEvent, column: Ui5TableColumnDefinition) {
  if (column.resizable === false || (event.pointerType === 'mouse' && event.button !== 0))
    return
  const header = (event.currentTarget as HTMLElement).parentElement
  resizingColumn.value = {
    column,
    pointerId: event.pointerId,
    startX: event.clientX,
    startWidth: header?.getBoundingClientRect().width || Number.parseFloat(column.width || '') || 48,
    currentX: event.clientX,
    containerLeft: rootElement.value?.querySelector<HTMLElement>('.sapUiTableCnt')?.getBoundingClientRect().left ?? 0,
    moved: false,
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}
function onResizePointerMove(event: PointerEvent) {
  const resizing = resizingColumn.value
  if (!resizing || resizing.pointerId !== event.pointerId)
    return
  resizing.currentX = event.clientX
  if (!resizing.moved && Math.abs(event.clientX - resizing.startX) >= 5) {
    resizing.moved = true
    triggerRef(resizingColumn)
    // The guide element is created by the render this triggers; position it once it exists.
    void nextTick(applyResizeIndicatorPosition)
    return
  }
  applyResizeIndicatorPosition()
}
function onResizePointerUp(event: PointerEvent) {
  const resizing = resizingColumn.value
  if (!resizing || resizing.pointerId !== event.pointerId)
    return
  const currentX = Number.isFinite(event.clientX) ? event.clientX : resizing.currentX
  if (resizing.moved) {
    const direction = localeIsRtl.value ? -1 : 1
    const width = Math.max(getMinColumnWidth(), resizing.column.minWidth ?? 0, Math.round(resizing.startWidth + (currentX - resizing.startX) * direction))
    const nextWidth = `${width}px`
    if (resizing.column.width !== nextWidth) {
      if (!fireColumnResize(resizing.column, nextWidth)) {
        resizingColumn.value = null
        return
      }
      setUi5TableColumnProperty(resizing.column, 'width', nextWidth)
    }
  }
  resizingColumn.value = null
}
function onResizePointerCancel(event: PointerEvent) {
  if (resizingColumn.value?.pointerId === event.pointerId)
    resizingColumn.value = null
}
function resizeHeaderColumnsByKeyboard(columnIndex: number, headerRowIndex: number, direction: -1 | 1) {
  const header = headerRows.value[headerRowIndex]?.cells.find(cell => cell.columnIndex === columnIndex)
  if (!header)
    return

  const resizableColumns = columns.value.slice(header.columnIndex, header.columnIndex + header.span).filter(column => column.resizable !== false)
  if (!resizableColumns.length)
    return

  const rowHeight = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  let remainingDelta = direction * rowHeight
  const getWidth = (column: Ui5TableColumnDefinition) => {
    const index = columns.value.indexOf(column)
    const renderedCell = rootElement.value?.querySelector<HTMLElement>(`.sapUiTableDataCell[data-ui5-column-index="${index}"], .sapUiTableHeaderDataCell[data-ui5-column-index="${index}"]`)
    const renderedWidth = renderedCell?.getBoundingClientRect().width
    const explicitWidth = Number.parseFloat(column.width ?? '')
    return Math.round(renderedWidth || explicitWidth || 48)
  }

  resizableColumns.forEach((column, index) => {
    const width = getWidth(column)
    const sharedDelta = Math.round(remainingDelta / (resizableColumns.length - index))
    const minWidth = Math.max(getMinColumnWidth(), column.minWidth ?? 0)
    const nextWidth = Math.max(minWidth, width + sharedDelta)
    const appliedDelta = nextWidth - width
    if (appliedDelta) {
      const nextValue = `${nextWidth}px`
      if (fireColumnResize(column, nextValue))
        setUi5TableColumnProperty(column, 'width', nextValue)
      else
        return
    }
    remainingDelta -= appliedDelta
  })
}
function getMinColumnWidth() {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 88 : 48
}
function onColumnDragStart(event: DragEvent, column: Ui5TableColumnDefinition) {
  if (!localProps.enableColumnReordering || !event.dataTransfer) {
    event.preventDefault()
    return
  }
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', columnOrderToken(column))
}
function onColumnDrop(event: DragEvent, target: Ui5TableColumnDefinition) {
  const sourceToken = event.dataTransfer?.getData('text/plain')
  if (!sourceToken)
    return
  const source = registeredColumnList.value.find(column => columnOrderToken(column) === sourceToken)
  if (source) {
    const targetIndex = orderedColumnList.value.indexOf(target)
    moveColumn(source, targetIndex)
  }
}
interface ActiveRowsDrag {
  row: DisplayRow
  sources: Ui5TableDragDropConfig[]
}
const activeRowsDrag = shallowRef<ActiveRowsDrag | null>(null)
const activeRowsDrop = shallowRef<{ index: number, position: Ui5TableRelativeDropPosition, configs: Ui5TableDragDropConfig[] } | null>(null)
function rowDragDropConfig(value: unknown): Ui5TableDragDropConfig | undefined {
  return value !== null && typeof value === 'object' ? value as Ui5TableDragDropConfig : undefined
}
function hasEnabledRowsDragSource() {
  return dragDropConfigValues.value.some((value) => {
    const config = rowDragDropConfig(value)
    return config != null && config.enabled !== false && config.sourceAggregation === 'rows'
  })
}
function enabledRowsDragSources() {
  return dragDropConfigValues.value.flatMap((value) => {
    const config = rowDragDropConfig(value)
    return config && config.enabled !== false && config.sourceAggregation === 'rows' ? [config] : []
  })
}
function enabledRowsDropTargets(drag: ActiveRowsDrag) {
  return dragDropConfigValues.value.flatMap((value) => {
    const config = rowDragDropConfig(value)
    if (!config || config.enabled === false || config.dropEffect === 'None' || config.targetAggregation !== 'rows')
      return []
    return drag.sources.some(source => (source.groupName ?? null) === (config.groupName ?? null)) ? [config] : []
  })
}
function rowDragPayload(row: DisplayRow, browserEvent: Event): Ui5TableDragStartEvent<DataRow> {
  return {
    target: { row: row.row, index: row.index, bindingContext: contextForIndex(row.index) },
    browserEvent,
  }
}
function rowDropPosition(event: DragEvent, target: HTMLElement, config: Ui5TableDragDropConfig): Ui5TableRelativeDropPosition {
  const requestedPosition = config.dropPosition ?? 'On'
  if (requestedPosition === 'On')
    return 'On'
  const bounds = target.getBoundingClientRect()
  const offset = Math.max(0, Math.min(bounds.height, event.clientY - bounds.top))
  if (requestedPosition === 'Between')
    return offset < bounds.height / 2 ? 'Before' : 'After'
  const edgeSize = bounds.height / 4
  if (offset < edgeSize)
    return 'Before'
  if (offset > bounds.height - edgeSize)
    return 'After'
  return 'On'
}
function rowDropPayload(drag: ActiveRowsDrag, target: DisplayRow, position: Ui5TableRelativeDropPosition, browserEvent: Event): Ui5TableDropEvent<DataRow> {
  const payload: Ui5TableDropEvent<DataRow> = {
    draggedControl: { row: drag.row.row, index: drag.row.index, bindingContext: contextForIndex(drag.row.index) },
    droppedControl: { row: target.row, index: target.index, bindingContext: contextForIndex(target.index) },
    dropPosition: position,
    browserEvent,
    defaultPrevented: false,
    preventDefault: () => { payload.defaultPrevented = true },
  }
  return payload
}
function sameRowsBindingContext(source: DisplayRow, target: DisplayRow) {
  const sourceContext = contextForIndex(source.index)
  const targetContext = contextForIndex(target.index)
  if (sourceContext && targetContext) {
    if (sourceContext === targetContext)
      return true
    const sourcePath = (sourceContext as { getPath?: () => string }).getPath?.()
    const targetPath = (targetContext as { getPath?: () => string }).getPath?.()
    if (sourcePath && targetPath)
      return sourcePath === targetPath
  }
  return source.row === target.row
}
function isValidRowsDropTarget(source: DisplayRow, target: DisplayRow) {
  return !target.empty
    && !target.groupHeader
    && !target.summary
    && !sameRowsBindingContext(source, target)
}
function resolveRowsDropTarget(source: DisplayRow, target: DisplayRow, position: Ui5TableRelativeDropPosition) {
  let resolvedTarget: DisplayRow | undefined = target
  if (target.empty) {
    if (position === 'On')
      return undefined
    resolvedTarget = [...displayRows.value].reverse().find(row => !row.empty && !row.groupHeader && !row.summary)
    if (!resolvedTarget)
      return undefined
  }
  return isValidRowsDropTarget(source, resolvedTarget) ? resolvedTarget : undefined
}
function onKeyboardRowsReorder(event: KeyboardEvent, target: Element) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || !['ArrowUp', 'ArrowDown'].includes(event.key))
    return false

  const rowElement = target.closest<HTMLElement>('tr.sapUiTableContentRow[data-sap-ui-draggable="true"][data-ui5-row-index]')
  const sourceIndex = Number(rowElement?.dataset.ui5RowIndex)
  const sourcePosition = displayRows.value.findIndex(row => row.index === sourceIndex && !row.empty)
  if (sourcePosition < 0)
    return false
  const source = displayRows.value[sourcePosition]!
  if (source.groupHeader || source.summary)
    return false

  const sources = dragDropConfigValues.value.flatMap((value) => {
    const config = rowDragDropConfig(value)
    return config?.enabled !== false && config?.keyboardHandling && config.sourceAggregation === 'rows' ? [config] : []
  })
  const targets = dragDropConfigValues.value.flatMap((value) => {
    const config = rowDragDropConfig(value)
    return config?.enabled !== false
      && config?.keyboardHandling
      && config.targetAggregation === 'rows'
      && config.dropPosition === 'Between'
      && config.dropEffect !== 'None'
      ? [config]
      : []
  })
  const matchingSources = sources.filter(source => targets.some(target => (target.groupName ?? null) === (source.groupName ?? null)))
  const matchingTargets = targets.filter(target => matchingSources.some(source => (source.groupName ?? null) === (target.groupName ?? null)))
  if (!matchingSources.length || !matchingTargets.length)
    return false

  event.preventDefault()
  const direction = event.key === 'ArrowDown' ? 1 : -1
  const candidate = displayRows.value[sourcePosition + direction]
  const dropTarget = candidate && resolveRowsDropTarget(source, candidate, direction > 0 ? 'After' : 'Before')
  if (!dropTarget)
    return true

  const drag = { row: source, sources: matchingSources }
  const dragStartEvent = new Event('dragstart', { cancelable: true })
  const dragStart = rowDragPayload(source, dragStartEvent)
  for (const config of matchingSources)
    config.dragStart?.(dragStart)
  if (dragStartEvent.defaultPrevented)
    return true

  const dragEnterEvent = new Event('dragenter', { cancelable: true })
  const acceptedTargets: Array<{ config: Ui5TableDragDropConfig, payload: Ui5TableDropEvent<DataRow> }> = []
  for (const config of matchingTargets) {
    const payload = rowDropPayload(drag, dropTarget, direction > 0 ? 'After' : 'Before', dragEnterEvent)
    config.dragEnter?.(payload)
    if (!payload.defaultPrevented)
      acceptedTargets.push({ config, payload })
  }

  if (acceptedTargets.length) {
    const dropEvent = new Event('drop', { cancelable: true })
    for (const { config } of acceptedTargets)
      config.drop?.(rowDropPayload(drag, dropTarget, direction > 0 ? 'After' : 'Before', dropEvent))
  }
  const dragEndEvent = new Event('dragend')
  const dragEnd = rowDragPayload(source, dragEndEvent)
  for (const config of matchingSources)
    config.dragEnd?.(dragEnd)
  return true
}
function onRowsDragStart(event: DragEvent, row: DisplayRow) {
  const sources = enabledRowsDragSources()
  if (!sources.length || row.empty || row.groupHeader || row.summary || !event.dataTransfer) {
    event.preventDefault()
    return
  }
  activeRowsDrag.value = { row, sources }
  activeRowsDrop.value = null
  event.dataTransfer.setData('text/plain', String(row.index))
  const payload = rowDragPayload(row, event)
  for (const config of sources)
    config.dragStart?.(payload)
  if (event.defaultPrevented)
    activeRowsDrag.value = null
}
function onRowsDragEnter(event: DragEvent, row: DisplayRow) {
  const drag = activeRowsDrag.value
  if (!drag)
    return
  const configs = enabledRowsDropTargets(drag)
  const targets = configs.flatMap((config) => {
    const position = rowDropPosition(event, event.currentTarget as HTMLElement, config)
    const dropTarget = resolveRowsDropTarget(drag.row, row, position)
    return dropTarget ? [{ config, payload: rowDropPayload(drag, dropTarget, position, event) }] : []
  })
  const acceptedTargets = targets.filter(({ config, payload }) => {
    config.dragEnter?.(payload)
    return !payload.defaultPrevented
  })
  if (!acceptedTargets.length) {
    activeRowsDrop.value = { index: -1, position: 'On', configs: [] }
    return
  }
  event.preventDefault()
  activeRowsDrop.value = {
    index: acceptedTargets[0]!.payload.droppedControl.index,
    position: acceptedTargets[0]!.payload.dropPosition,
    configs: acceptedTargets.map(({ config }) => config),
  }
}
function onRowsDragOver(event: DragEvent, row: DisplayRow) {
  const drag = activeRowsDrag.value
  const activeDrop = activeRowsDrop.value
  if (!drag || !activeDrop?.configs.length)
    return
  const configs = activeDrop.configs
  const targets = configs.flatMap((config) => {
    const position = rowDropPosition(event, event.currentTarget as HTMLElement, config)
    const dropTarget = resolveRowsDropTarget(drag.row, row, position)
    return dropTarget ? [{ config, payload: rowDropPayload(drag, dropTarget, position, event) }] : []
  })
  const acceptedTargets = targets.filter(({ config, payload }) => {
    config.dragOver?.(payload)
    return !payload.defaultPrevented
  })
  if (!acceptedTargets.length) {
    activeRowsDrop.value = { index: -1, position: 'On', configs: [] }
    return
  }
  event.preventDefault()
  const effect = acceptedTargets[0]!.config.dropEffect ?? 'Move'
  if (event.dataTransfer)
    event.dataTransfer.dropEffect = effect.toLowerCase() as DataTransfer['dropEffect']
  activeRowsDrop.value = {
    index: acceptedTargets[0]!.payload.droppedControl.index,
    position: acceptedTargets[0]!.payload.dropPosition,
    configs: acceptedTargets.map(({ config }) => config),
  }
}
function onRowsDrop(event: DragEvent, row: DisplayRow) {
  const drag = activeRowsDrag.value
  const configs = drag
    ? activeRowsDrop.value ? activeRowsDrop.value.configs : enabledRowsDropTargets(drag)
    : []
  if (!drag)
    return
  const targets = configs.flatMap((config) => {
    const position = rowDropPosition(event, event.currentTarget as HTMLElement, config)
    const dropTarget = resolveRowsDropTarget(drag.row, row, position)
    return dropTarget ? [{ config, payload: rowDropPayload(drag, dropTarget, position, event) }] : []
  })
  if (!targets.length)
    return
  event.preventDefault()
  for (const target of targets)
    target.config.drop?.(target.payload)
  activeRowsDrop.value = null
}
function onRowsDragEnd(event: DragEvent) {
  const drag = activeRowsDrag.value
  if (drag) {
    const payload = rowDragPayload(drag.row, event)
    for (const config of drag.sources)
      config.dragEnd?.(payload)
  }
  activeRowsDrag.value = null
  activeRowsDrop.value = null
}
function addColumn(column: Ui5TableColumnDefinition) {
  omittedColumnProperties.value.delete(column.property)
  if (!registeredColumnList.value.some(item => item.property === column.property))
    programmaticColumns.value = [...programmaticColumns.value, column]
  return api
}
function insertColumn(column: Ui5TableColumnDefinition, index: number) {
  addColumn(column)
  const inserted = resolveColumn(column)
  if (!inserted)
    return api
  const order = columns.value.filter(item => item !== inserted).map(columnOrderToken)
  order.splice(Math.max(0, Math.min(order.length, index)), 0, columnOrderToken(inserted))
  columnOrder.value = order
  return api
}
function removeColumn(columnRef: ColumnRef) {
  const column = resolveColumn(columnRef)
  if (!column)
    return undefined
  omittedColumnProperties.value.add(column.property)
  programmaticColumns.value = programmaticColumns.value.filter(item => item.property !== column.property)
  const removedToken = columnOrderToken(column)
  columnOrder.value = columnOrder.value.filter(token => token !== removedToken)
  return column
}
function removeAllColumns() {
  const removed = [...registeredColumnList.value]
  omittedColumnProperties.value = new Set(removed.map(column => column.property))
  programmaticColumns.value = []
  columnOrder.value = []
  return removed
}
function destroyColumns() {
  removeAllColumns()
  return api
}
function onHeaderClick(column: Ui5TableColumnDefinition, event: Event) {
  const header = event.currentTarget
  const target = event.target
  const targetIsControl = target instanceof Element
    && target.closest('button, a, input, select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="combobox"], [contenteditable="true"]')
  if (header instanceof HTMLElement && !targetIsControl)
    header.focus({ preventScroll: true })

  if (targetIsControl || event.defaultPrevented)
    return
  if (column.headerMenu && header instanceof HTMLTableCellElement && header.colSpan === 1) {
    if (openColumnMenuForColumn(column))
      return
  }

  if (column.sortProperty) {
    const order: Ui5TableSortOrder = column.sortOrder === 'Ascending' ? 'Descending' : 'Ascending'
    sort(column, order)
  }
}
type Ui5TableAriaHasPopup = 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree' | 'true' | 'false'

const ARIA_HAS_POPUP_TYPES = new Set(['dialog', 'grid', 'listbox', 'menu', 'tree', 'true', 'false'])
function headerAriaHasPopupType(column: Ui5TableColumnDefinition): Ui5TableAriaHasPopup | undefined {
  const headerMenu = column.headerMenu as { getAriaHasPopupType?: () => string } | null | undefined
  if (headerMenu) {
    const popupType = headerMenu.getAriaHasPopupType?.()
    const normalized = popupType?.toLowerCase()
    return normalized && ARIA_HAS_POPUP_TYPES.has(normalized)
      ? normalized as Ui5TableAriaHasPopup
      : undefined
  }

  const hasMenuItems = localProps.enableColumnFreeze
    || localProps.showColumnVisibilityMenu
    || Boolean(column.sortProperty && column.showSortMenuEntry !== false)
    || Boolean(column.filterProperty && column.showFilterMenuEntry !== false)
    || Boolean(enableGroupingValue.value && column.sortProperty)
  return hasMenuItems ? 'menu' : undefined
}

function headerSortOrder(column: Ui5TableColumnDefinition) {
  return column.sorted === false ? 'None' : column.sortOrder ?? 'None'
}

const ariaSortOrder = { None: 'none', Ascending: 'ascending', Descending: 'descending' } as const

function headerLabelId(columnIndex: number, rowIndex: number) {
  return `${tableDomId.value}-header-label-${columnIndex}-${rowIndex}`
}
function headerLabelIsRequired(column: Ui5TableColumnDefinition) {
  const labels = column.multiLabels ?? []
  let label: unknown = column.label
  for (let index = labels.length - 1; index >= 0; index--) {
    if (headerSpanAt(column, index) === 1) {
      label = labels[index]
      break
    }
  }
  if (!label || typeof label !== 'object')
    return false
  const control = label as { getRequired?: () => boolean, required?: boolean }
  return typeof control.getRequired === 'function' ? control.getRequired() : control.required === true
}
function headerLabelledBy(column: Ui5TableColumnDefinition, columnIndex: number, rowIndex: number) {
  const ids = [headerLabelId(columnIndex, rowIndex)]
  if (columnIndex < computedFixedColumnCount.value)
    ids.push(ariaFixedColumnId.value)
  if (headerLabelIsRequired(column))
    ids.push(ariaRequiredColumnId.value)
  return ids.join(' ')
}
function onColumnHeaderContextMenu(event: MouseEvent, column: Ui5TableColumnDefinition) {
  const hasSortItems = Boolean(column.sortProperty && column.showSortMenuEntry !== false)
  const hasFilterItem = Boolean(column.filterProperty && column.showFilterMenuEntry !== false)
  const hasGroupItem = Boolean(enableGroupingValue.value && column.sortProperty)
  const hasFreezeItem = localProps.enableColumnFreeze
  const customHeaderMenu = column.headerMenu as { openBy?: (element: HTMLElement) => void } | null | undefined
  const customLegacyMenu = column.menu as { openBy?: (element: HTMLElement) => void } | null | undefined
  const isSpanningHeader = event.currentTarget instanceof HTMLTableCellElement && event.currentTarget.colSpan > 1
  if (!customHeaderMenu?.openBy && !customLegacyMenu?.openBy && !hasSortItems && !hasFilterItem && !hasGroupItem && !hasFreezeItem && !localProps.showColumnVisibilityMenu)
    return
  event.preventDefault()
  if (!customHeaderMenu?.openBy && !fireColumnSelect(column))
    return
  const activeMenu = customHeaderMenu?.openBy
    ? customHeaderMenu
    : customLegacyMenu?.openBy ? customLegacyMenu : column.menu ?? column.headerMenu
  closeOtherColumnMenus(column, activeMenu)
  if (customHeaderMenu?.openBy) {
    customHeaderMenu.openBy(event.currentTarget as HTMLElement)
    return
  }
  if (isSpanningHeader)
    return
  if (customLegacyMenu?.openBy) {
    if (fireUi5TableColumnMenuOpen(column, customLegacyMenu))
      customLegacyMenu.openBy(event.currentTarget as HTMLElement)
    return
  }
  if (!fireUi5TableColumnMenuOpen(column, column.menu ?? getDefaultColumnMenuAdapter(column)))
    return
  showColumnMenu(column, event.currentTarget as HTMLElement, event.clientX, event.clientY)
}
function openColumnMenuForColumn(column: Ui5TableColumnDefinition, menu?: unknown, beforeOpen?: (menu: unknown) => boolean) {
  const customMenu = (menu ?? column.headerMenu ?? column.menu) as { openBy?: (element: HTMLElement) => void } | null | undefined
  const isModernHeaderMenu = Boolean(column.headerMenu && sameUi5Instance(customMenu, column.headerMenu))
  if (!isModernHeaderMenu && !fireColumnSelect(column))
    return false

  closeOtherColumnMenus(column, customMenu)
  const columnIndex = indexOfColumn(column)
  const opener = rootElement.value?.querySelector<HTMLElement>(`thead [data-ui5-column-index="${columnIndex}"]`)
  if (customMenu?.openBy && opener) {
    if (!(column.headerMenu && sameUi5Instance(customMenu, column.headerMenu)) && !(beforeOpen ?? ((value: unknown) => fireUi5TableColumnMenuOpen(column, value)))(customMenu))
      return true
    columnMenuOpener = opener
    customMenu.openBy(opener)
    return true
  }

  const hasActions = Boolean(
    (column.sortProperty && column.showSortMenuEntry !== false)
    || (column.filterProperty && column.showFilterMenuEntry !== false)
    || (enableGroupingValue.value && column.sortProperty)
    || localProps.enableColumnFreeze
    || localProps.showColumnVisibilityMenu,
  )
  if (!opener || (!customMenu && !hasActions))
    return false
  const menuForEvent = customMenu ?? column.menu ?? getDefaultColumnMenuAdapter(column)
  if (!(column.headerMenu && sameUi5Instance(customMenu, column.headerMenu)) && !(beforeOpen ?? ((value: unknown) => fireUi5TableColumnMenuOpen(column, value)))(menuForEvent))
    return true

  const rect = opener.getBoundingClientRect()
  showColumnMenu(column, opener, rect.left, rect.bottom)
  return true
}
function sameUi5Instance(left: unknown, right: unknown) {
  if (left === right)
    return true
  return typeof left === 'object' && left !== null && typeof right === 'object' && right !== null && toRaw(left) === toRaw(right)
}
function closeOtherColumnMenus(column: Ui5TableColumnDefinition, activeMenu?: unknown) {
  if (columnMenu.value && columnMenu.value.column !== column)
    closeColumnMenu()

  const closedMenus = new Set<unknown>()
  for (const otherColumn of orderedColumnList.value) {
    if (otherColumn === column)
      continue

    for (const menu of [otherColumn.menu, otherColumn.headerMenu]) {
      if (!menu || sameUi5Instance(menu, activeMenu) || [...closedMenus].some(closedMenu => sameUi5Instance(menu, closedMenu)))
        continue
      closedMenus.add(menu)
      const close = (menu as { close?: () => void }).close
      close?.call(menu)
    }
  }
}
function getDefaultColumnMenuAdapter(column: Ui5TableColumnDefinition) {
  let menu = defaultColumnMenuAdapters.get(column)
  if (!menu) {
    menu = {
      openBy: (element) => {
        const rect = element.getBoundingClientRect()
        showColumnMenu(column, element, rect.left, rect.bottom)
      },
      close: () => {
        if (columnMenu.value?.column === column)
          closeColumnMenu()
      },
      isOpen: () => columnMenu.value?.column === column,
    }
    defaultColumnMenuAdapters.set(column, menu)
  }
  return menu
}
function showColumnMenu(column: Ui5TableColumnDefinition, opener: HTMLElement, x: number, y: number) {
  columnMenuOpener = opener
  const hasSortItems = Boolean(column.sortProperty && column.showSortMenuEntry !== false)
  const hasFilterItem = Boolean(column.filterProperty && column.showFilterMenuEntry !== false)
  const hasGroupItem = Boolean(enableGroupingValue.value && column.sortProperty)
  const hasFreezeItem = localProps.enableColumnFreeze
  const width = 240
  const itemCount = Number(hasSortItems) * 2 + Number(hasFilterItem) + Number(hasGroupItem) + Number(hasFreezeItem) + Number(localProps.showColumnVisibilityMenu)
  const height = Math.min(360, Math.max(48, itemCount * (tableDensity.value === 'cozy' ? 44 : 32) + 8))
  const scrollX = window.scrollX
  const scrollY = window.scrollY
  columnSubmenuStyle.value = undefined
  columnMenu.value = {
    left: Math.max(scrollX, Math.min(x + scrollX, scrollX + window.innerWidth - width)),
    top: Math.max(scrollY, Math.min(y + scrollY, scrollY + window.innerHeight - height)),
    column,
    view: 'main',
    filterValue: column.filterValue ?? '',
  }
  void nextTick(() => {
    markFirstColumnMenuItem()
    focusColumnMenuItem(columnMenuElement.value?.querySelector<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"], input'), true)
  })
}
function markFirstColumnMenuItem() {
  columnMenuElement.value?.querySelector<HTMLElement>('.sapUiMnuLst > .sapUiMnuItm')?.classList.add('sapUiMnuItmFirst')
}
function focusColumnMenuItem(item: HTMLElement | null | undefined, hovered = false) {
  if (!item)
    return
  for (const menuRoot of [columnMenuElement.value, columnSubmenuElement.value]) {
    menuRoot?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"]').forEach(menuItem => menuItem.classList.toggle('sapUiMnuItmHov', hovered && menuItem === item))
  }
  item.focus()
}
function openColumnVisibilitySubmenu() {
  if (!columnMenu.value)
    return
  columnMenu.value.view = 'columns'
  void nextTick(() => {
    const rect = columnMenuElement.value?.getBoundingClientRect()
    if (rect) {
      columnSubmenuStyle.value = {
        left: `${Math.ceil(rect.right + window.scrollX - 4)}px`,
        top: `${rect.top + window.scrollY + 4}px`,
      }
    }
    focusColumnMenuItem(columnSubmenuElement.value?.querySelector<HTMLElement>('[role="menuitemcheckbox"]'), true)
  })
}
function closeColumnVisibilitySubmenu() {
  if (!columnMenu.value)
    return
  columnMenu.value.view = 'main'
  void nextTick(() => {
    focusColumnMenuItem(columnMenuElement.value?.querySelector<HTMLElement>('[aria-haspopup="menu"]'), true)
  })
}
function onColumnMenuKeydown(event: KeyboardEvent) {
  if (!columnMenu.value || event.altKey || event.ctrlKey || event.metaKey)
    return

  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    if (columnMenu.value.view === 'columns')
      closeColumnVisibilitySubmenu()
    else
      closeColumnMenu(true)
    return
  }

  const target = event.target instanceof Element ? event.target : null
  if (event.key === 'ArrowRight' && columnMenu.value.view === 'main' && target?.closest('[aria-haspopup="menu"]')) {
    event.preventDefault()
    event.stopPropagation()
    openColumnVisibilitySubmenu()
    return
  }
  if (event.key === 'ArrowLeft' && columnMenu.value.view === 'columns') {
    event.preventDefault()
    event.stopPropagation()
    closeColumnVisibilitySubmenu()
    return
  }

  const navigationKeys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp']
  if (!navigationKeys.includes(event.key))
    return

  const activeMenu = columnMenu.value.view === 'columns' ? columnSubmenuElement.value : columnMenuElement.value
  const menuItems = Array.from(activeMenu?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"]') ?? [])
    .filter(item => !item.hasAttribute('disabled') && item.getAttribute('aria-disabled') !== 'true')
  if (!menuItems.length)
    return

  const activeItem = target?.closest<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"]')
  const activeIndex = activeItem ? menuItems.indexOf(activeItem) : -1
  const lastIndex = menuItems.length - 1
  let nextIndex = activeIndex
  switch (event.key) {
    case 'ArrowDown':
      nextIndex = Math.min(lastIndex, activeIndex + 1)
      break
    case 'ArrowUp':
      nextIndex = activeIndex < 0 ? lastIndex : Math.max(0, activeIndex - 1)
      break
    case 'Home':
    case 'PageUp':
      nextIndex = event.key === 'Home' || activeIndex < 5 ? 0 : activeIndex - 5
      break
    case 'End':
    case 'PageDown':
      nextIndex = event.key === 'End' || activeIndex + 5 > lastIndex ? lastIndex : activeIndex + 5
      break
  }

  event.preventDefault()
  event.stopPropagation()
  focusColumnMenuItem(menuItems[nextIndex], true)
}
function closeColumnMenu(returnFocus = false) {
  const opener = columnMenuOpener
  columnMenu.value = null
  columnSubmenuStyle.value = undefined
  if (returnFocus)
    void nextTick(() => opener?.focus({ preventScroll: true }))
  columnMenuOpener = null
}
function onColumnMenuOutsidePointerDown(event: PointerEvent) {
  const target = event.target as Node
  if (columnMenu.value && !columnMenuElement.value?.contains(target) && !columnSubmenuElement.value?.contains(target))
    closeColumnMenu()
}
function toggleColumnVisibilityFromMenu(column: Ui5TableColumnDefinition) {
  const isVisible = column.visible !== false
  if (isVisible && registeredColumnList.value.filter(item => item.visible !== false).length <= 1)
    return
  setColumnVisible(column, !isVisible)
}
function applyColumnMenuSort(order: Ui5TableSortOrder, event: MouseEvent) {
  const menu = columnMenu.value
  if (!menu)
    return
  sort(menu.column, order, event.ctrlKey)
  closeColumnMenu()
}
function applyColumnMenuFilter() {
  const menu = columnMenu.value
  if (!menu)
    return
  filter(menu.column, menu.filterValue)
  closeColumnMenu()
}
function applyColumnMenuCustomFilter() {
  const menu = columnMenu.value
  if (!menu)
    return
  emitTableEvent('customFilter', { column: menu.column })
  closeColumnMenu()
}
function applyColumnMenuGroup() {
  const menu = columnMenu.value
  if (!menu)
    return
  setGroupBy(menu.column)
  closeColumnMenu()
}
function applyColumnMenuFreeze() {
  const menu = columnMenu.value
  if (!menu)
    return
  const columnIndex = indexOfColumn(menu.column)
  if (columnIndex < 0)
    return
  const isFixedThroughColumn = columnIndex + maxHeaderSpan(menu.column) === computedFixedColumnCount.value
  if (fireColumnFreeze(menu.column))
    setFixedColumnCount(isFixedThroughColumn ? 0 : columnIndex + 1)
  closeColumnMenu()
}
function onHeaderKeydown(column: Ui5TableColumnDefinition, event: KeyboardEvent) {
  if (event.target !== event.currentTarget)
    return

  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault()
    const direction: -1 | 1 = event.key === 'ArrowRight' ? 1 : -1
    const moveDirection: -1 | 1 = localeIsRtl.value ? (direction === 1 ? -1 : 1) : direction
    moveColumnByKeyboard(column, moveDirection)
    return
  }

  if (event.key === ' ') {
    event.preventDefault()
    return
  }
  if (event.key !== 'Enter')
    return
  event.preventDefault()
  openColumnMenuForColumn(column)
}
function hasCellClickListeners() {
  return Object.keys(componentInstance?.vnode.props ?? {}).some(key => /^onCellClick(?:Once)?$/i.test(key))
}
function emitCellClick(cell: HTMLElement, entry: DisplayRow, column: Ui5TableColumnDefinition, columnIndex: number) {
  const cellClickEvent: Ui5TableCellClickEvent = {
    cellControl: getCellControlInstance(entry.slotIndex, column),
    cellDomRef: cell,
    rowIndex: entry.index,
    columnIndex,
    columnId: (column as any).id || column.property,
    rowBindingContext: contextForIndex(entry.index),
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('cellClick', cellClickEvent)
  return cellClickEvent
}
function onCellClick(event: MouseEvent, entry: DisplayRow, column: Ui5TableColumnDefinition, columnIndex: number) {
  const cell = event.currentTarget as HTMLElement
  const clickedUi5Control = event.target instanceof Element && event.target.closest('.sapMBtnBase,.sapMInputBase,.sapMLnk,.sapMSlt,.sapMCb,.sapMRI,.sapMSegBBtn,.sapUiIconPointer,.sapMBtnIcon,.sapMObjStatusActive')
  if (clickedUi5Control)
    return
  const selectedText = cell.ownerDocument.defaultView?.getSelection()?.toString()
  if (!event.shiftKey && selectedText && selectedText !== '\n')
    return
  const interactiveTarget = event.target instanceof Element && event.target.closest('input,select,textarea,button,[role="combobox"],[role="checkbox"]')
  if (!interactiveTarget)
    cell.focus()
  const cellClickEvent = emitCellClick(cell, entry, column, columnIndex)
  if (cellClickEvent.defaultPrevented) {
    event.preventDefault()
    return
  }
  if (!clickedUi5Control && (localProps.selectionBehavior === 'Row' || localProps.selectionBehavior === 'RowOnly'))
    toggleRow(entry.index, event.shiftKey)
}
function onRowActionCellClick(event: MouseEvent, entry: DisplayRow) {
  const interactiveTarget = event.target instanceof Element && event.target.closest('input,select,textarea,button,a,[contenteditable="true"],[role="combobox"],[role="checkbox"]')
  if (!interactiveTarget && (localProps.selectionBehavior === 'Row' || localProps.selectionBehavior === 'RowOnly'))
    toggleRow(entry.index, event.shiftKey)
}
function onCellContextMenu(event: MouseEvent, entry: DisplayRow, column: Ui5TableColumnDefinition, columnIndex: number) {
  const cellContextmenuEvent: Ui5TableCellContextMenuEvent = {
    cellControl: getCellControlInstance(entry.slotIndex, column),
    cellDomRef: event.currentTarget,
    rowIndex: entry.index,
    columnIndex,
    columnId: (column as any).id || column.property,
    rowBindingContext: contextForIndex(entry.index),
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('cellContextmenu', cellContextmenuEvent)
  if (cellContextmenuEvent.defaultPrevented) {
    event.preventDefault()
    return
  }
  if (entry.summary)
    return
  if (entry.groupHeader) {
    openRowContextMenu(event, entry, columnIndex, event.currentTarget as HTMLElement)
    return
  }
  if (contextMenuValue.value) {
    openRowContextMenu(event, entry, columnIndex, event.currentTarget as HTMLElement)
    return
  }
  if (localProps.enableCellFilter && column.filterProperty && column.showFilterMenuEntry !== false) {
    openCellFilterMenu(event, entry, column)
  }
}
function onRowContextMenu(event: MouseEvent, entry: DisplayRow) {
  openRowContextMenu(event, entry, null, event.currentTarget as HTMLElement)
}
function getRowsModelName() {
  const modelName = getBindingInfo('rows')?.model
  if (modelName)
    return modelName
  const modelSeparatorIndex = localProps.rowsPath.indexOf('>')
  return modelSeparatorIndex > 0 ? localProps.rowsPath.slice(0, modelSeparatorIndex) : undefined
}
function openRowContextMenu(event: MouseEvent, entry: DisplayRow, columnIndex: number | null, opener: HTMLElement) {
  const menu = entry.groupHeader ? groupHeaderRowContextMenuValue.value : contextMenuValue.value
  if (!menu)
    return false
  menu.setBindingContext?.(contextForIndex(entry.index), getRowsModelName())

  const beforeOpenEvent: Ui5BeforeOpenContextMenuEvent = {
    rowIndex: entry.index,
    columnIndex,
    contextMenu: menu,
    defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true },
  }
  emitTableEvent('beforeOpenContextMenu', beforeOpenEvent)
  if (beforeOpenEvent.defaultPrevented)
    return false
  menu.openAsContextMenu(event, opener)
  event.preventDefault()
  return true
}
function openCellFilterMenu(event: MouseEvent, entry: DisplayRow, column: Ui5TableColumnDefinition) {
  const filterProperty = column.filterProperty
  if (!filterProperty)
    return false
  event.preventDefault()
  cellFilterMenuOpener = event.currentTarget as HTMLElement
  const filterValue = getPathValue(entry.row, filterProperty)
  const width = 176
  const height = tableDensity.value === 'cozy' ? 44 : 32
  cellFilterMenu.value = {
    left: Math.max(0, Math.min(event.clientX, window.innerWidth - width)),
    top: Math.max(0, Math.min(event.clientY, window.innerHeight - height)),
    column,
    value: filterValue == null ? filterValue : String(filterValue),
  }
  void nextTick(() => cellFilterMenuElement.value?.querySelector<HTMLElement>('[role="menuitem"]')?.focus())
  return true
}
function closeCellFilterMenu(returnFocus = false) {
  cellFilterMenu.value = null
  if (returnFocus)
    void nextTick(() => cellFilterMenuOpener?.focus({ preventScroll: true }))
  cellFilterMenuOpener = null
}
function closeRowContextMenus() {
  closeCellFilterMenu()
  const closedMenus = new Set<unknown>()
  for (const menu of [contextMenuValue.value, groupHeaderRowContextMenuValue.value]) {
    if (!menu || [...closedMenus].some(closedMenu => sameUi5Instance(menu, closedMenu)))
      continue
    closedMenus.add(menu)
    const close = (menu as { close?: () => void }).close
    close?.call(menu)
  }
}
function applyCellFilterMenuAction() {
  const menu = cellFilterMenu.value
  if (!menu)
    return
  closeCellFilterMenu()
  if (localProps.enableCustomFilter)
    emitTableEvent('customFilter', { column: menu.column, value: menu.value })
  else
    filter(menu.column, menu.value)
}
function onCellFilterMenuOutsidePointerDown(event: PointerEvent) {
  if (cellFilterMenu.value && !cellFilterMenuElement.value?.contains(event.target as Node))
    closeCellFilterMenu()
}
function bindRows(binding: Ui5TableBindingLike<DataRow> | Ui5BindingInput) {
  if (typeof binding === 'string' || (!('getLength' in binding) && !('getPath' in binding) && !('requestContexts' in binding)))
    return bindAggregation('rows', binding as Ui5BindingInput)
  unboundAggregations.delete('rows')
  const ownedBinding = aggregationBindings.get('rows')
  if (ownedBinding)
    disposeTableAggregationBinding(ownedBinding)
  aggregationBindings.delete('rows')
  bindingValue.value = binding
  emit('update:binding', binding)
  return api
}
function unbindRows() {
  const ownedBinding = aggregationBindings.get('rows')
  if (ownedBinding) {
    disposeTableAggregationBinding(ownedBinding)
    aggregationBindings.delete('rows')
  }
  bindingValue.value = undefined
  unboundAggregations.add('rows')
  emit('update:binding', undefined)
  return api
}
function refreshBoundColumns() {
  const binding = columnBindingValue.value
  const active = aggregationBindings.get('columns')
  if (!binding) {
    active?.created.forEach(destroyBoundColumnItem)
    if (active)
      active.created = []
    boundColumnDefinitions.value = []
    return
  }
  const length = Math.max(0, binding.getLength?.() ?? binding.getAllCurrentContexts?.().length ?? binding.contexts?.value.length ?? 0)
  const contexts = binding.getAllCurrentContexts?.() ?? binding.getContexts?.(0, length) ?? binding.contexts?.value ?? []
  const previousCreated = active?.created ?? []
  const nextCreated: unknown[] = []
  boundColumnDefinitions.value = contexts.flatMap((context, index) => {
    if (!context)
      return []
    const getObject = (context as Ui5ModelBindingContext | null)?.getObject
    const contextObject = typeof getObject === 'function'
      ? getObject.call(context)
      : context
    let candidate: unknown = contextObject
    if (active?.info.factory) {
      candidate = active.info.factory.call(api, `${getId()}-column-${index}`, context)
    }
    else if (active?.info.template) {
      const clone = (active.info.template as { clone?: unknown }).clone
      if (typeof clone !== 'function')
        throw new TypeError(`Aggregation binding template for "columns" must provide clone(id).`)
      candidate = clone.call(active.info.template, `${getId()}-column-${index}`)
    }
    if (candidate && typeof candidate === 'object') {
      nextCreated.push(candidate)
      const setContext = (candidate as { setBindingContext?: unknown }).setBindingContext
      if (typeof setContext === 'function')
        setContext.call(candidate, context, active?.modelName || undefined)
    }
    const definition = candidate && typeof candidate === 'object' && 'property' in candidate
      ? candidate
      : contextObject
    return definition && typeof definition === 'object' && 'property' in definition
      ? [{ ...(definition as Ui5TableColumnDefinition) }]
      : []
  })
  if (active)
    active.created = nextCreated
  previousCreated.forEach((value) => {
    if (!nextCreated.includes(value))
      destroyBoundColumnItem(value)
  })
  omittedColumnProperties.value = new Set([...omittedColumnProperties.value].filter(property => boundColumnDefinitions.value.every(column => column.property !== property)))
}
function destroyBoundColumnItem(value: unknown) {
  const destroy = (value as { destroy?: unknown } | null)?.destroy
  if (typeof destroy === 'function')
    destroy.call(value)
}
function bindColumns(binding: Ui5TableBindingLike<DataRow>) {
  unbindColumns()
  columnBindingValue.value = binding
  refreshBoundColumns()
  const changeBinding = binding as Ui5TableBindingLike<DataRow> & { attachChange?: (handler: () => void, listener?: unknown) => unknown }
  if (typeof changeBinding.attachChange === 'function') {
    columnBindingChangeHandler = () => refreshBoundColumns()
    changeBinding.attachChange(columnBindingChangeHandler, api)
  }
  return api
}
function unbindColumns() {
  const ownedBinding = aggregationBindings.get('columns')
  if (ownedBinding) {
    disposeTableAggregationBinding(ownedBinding)
    aggregationBindings.delete('columns')
  }
  const binding = columnBindingValue.value as (Ui5TableBindingLike<DataRow> & { detachChange?: (handler: () => void, listener?: unknown) => unknown }) | undefined
  if (binding && columnBindingChangeHandler)
    binding.detachChange?.(columnBindingChangeHandler, api)
  columnBindingChangeHandler = undefined
  columnBindingValue.value = undefined
  boundColumnDefinitions.value = []
  return api
}
function disposeTableAggregationBinding(binding: GridTableAggregationBinding) {
  binding.stopModelWatch?.()
  binding.stopNativeV2Refresh?.()
  binding.stopNativeV2Refresh = undefined
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
  binding.created.forEach(destroyBoundColumnItem)
  binding.created = []
  if (binding.info.templateShareable === false && binding.info.template)
    destroyBoundColumnItem(binding.info.template)
  delete binding.info.binding
}
function normalizeODataSorters(value: unknown): ODataSorter[] {
  if (value == null)
    return []
  const sorters = Array.isArray(value) ? value : [value]
  return sorters.map((sorter) => {
    if (!sorter || typeof sorter !== 'object')
      throw new TypeError('An OData aggregation sorter must be an object.')
    const details = sorter as Record<string, unknown>
    const path = details.path ?? details.sPath
    if (typeof path !== 'string' || !path.trim())
      throw new TypeError('An OData aggregation sorter requires a path.')
    return { path, descending: Boolean(details.descending ?? details.bDescending) }
  })
}
function normalizeODataFilter(value: unknown): ODataFilterInput | undefined {
  if (value == null || value === '')
    return undefined
  if (typeof value === 'string')
    return value
  if (Array.isArray(value)) {
    const filters = value.map(normalizeODataFilter).filter((filter): filter is ODataFilterDescriptor => Boolean(filter))
    return filters.length ? { filters, and: true } : undefined
  }
  if (typeof value !== 'object')
    throw new TypeError('An OData aggregation filter must be an object or expression.')
  const details = value as Record<string, unknown>
  const children = details.filters ?? details.aFilters
  if (Array.isArray(children)) {
    const filters = children.map(normalizeODataFilter).filter((filter): filter is ODataFilterDescriptor => Boolean(filter))
    return filters.length
      ? { filters, and: Boolean(details.and ?? details.bAnd ?? true) }
      : undefined
  }
  const path = details.path ?? details.sPath
  if (typeof path !== 'string' || !path.trim())
    throw new TypeError('An OData aggregation filter requires a path.')
  return {
    path,
    operator: String(details.operator ?? details.sOperator ?? 'EQ'),
    value1: Object.hasOwn(details, 'value1') ? details.value1 : details.oValue1,
    value2: Object.hasOwn(details, 'value2') ? details.value2 : details.oValue2,
    ...(details.caseSensitive !== undefined || details.bCaseSensitive !== undefined
      ? { caseSensitive: Boolean(details.caseSensitive ?? details.bCaseSensitive) }
      : {}),
  }
}
function bindAggregation(name: string, bindingInput: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5GridTableMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in ${api}`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" of ${api} is not supported!`)
  if (name !== 'rows' && name !== 'columns')
    throw new Error(`Aggregation "${name}" is not supported for binding on ${api}.`)
  const { info, modelName } = normalizeTableBindingInfo(bindingInput)
  if (!info.path)
    throw new TypeError(`Aggregation binding "${name}" requires a path.`)
  if (template !== undefined) {
    if (typeof template === 'function')
      info.factory = template as Ui5BindingInfo['factory']
    else
      info.template = template
  }
  if (name === 'columns' && !info.template && !info.factory)
    throw new Error(`Missing template or factory function for aggregation ${name} of ${api} !`)

  const previous = aggregationBindings.get(name)
  if (previous)
    disposeTableAggregationBinding(previous)
  if (name === 'rows') {
    unboundAggregations.delete(name)
    bindingValue.value = undefined
    emit('update:binding', undefined)
  }
  else {
    const current = columnBindingValue.value as (Ui5TableBindingLike<DataRow> & { detachChange?: (handler: () => void, listener?: unknown) => unknown }) | undefined
    if (current && columnBindingChangeHandler)
      current.detachChange?.(columnBindingChangeHandler, api)
    columnBindingChangeHandler = undefined
    columnBindingValue.value = undefined
    boundColumnDefinitions.value = []
  }

  const active: GridTableAggregationBinding = { info, modelName, created: [], onChange: () => {} }
  const publish = () => {
    if (aggregationBindings.get(name) !== active)
      return
    if (name === 'rows')
      return
    refreshBoundColumns()
  }
  let bindingGeneration = 0
  const bindToModel = () => {
    if (aggregationBindings.get(name) !== active)
      return
    const generation = ++bindingGeneration
    active.stopNativeV2Refresh?.()
    active.stopNativeV2Refresh = undefined
    active.binding?.detachChange?.(active.onChange)
    active.binding?.destroy?.()
    active.binding = undefined
    if (name === 'columns') {
      active.created.forEach(destroyBoundColumnItem)
      active.created = []
    }
    delete info.binding
    const model = modelContext.getModel(modelName) as (Ui5ModelInstance & Parameters<typeof loadLegacyUi5ODataListAdapter>[0] & {
      bindList?: (...args: unknown[]) => Ui5TableBindingLike<DataRow>
    }) | undefined
    if (!model) {
      if (name === 'rows') {
        bindingValue.value = undefined
        emit('update:binding', undefined)
      }
      else {
        columnBindingValue.value = undefined
        boundColumnDefinitions.value = []
      }
      return
    }
    if (typeof model.bindList !== 'function')
      throw new Error(`No list-binding model is available for ${api} aggregation "${name}".`)
    const parentContext = modelContext.getBindingContext(modelName) as (Ui5ModelBindingContext & { getBoundContext?: () => unknown }) | undefined
    const publishBinding = (binding: Ui5TableBindingLike<DataRow>) => {
      active.binding = binding
      info.binding = binding as unknown as Ui5BindingHandle
      if (name === 'columns')
        binding.attachChange?.(active.onChange)
      if (name === 'rows') {
        bindingValue.value = binding
        emit('update:binding', binding)
      }
      else {
        columnBindingValue.value = binding
      }
      publish()
    }
    if (model instanceof ODataModel) {
      const parentPath = parentContext?.getPath()
      const path = info.path!.startsWith('/')
        ? info.path!
        : parentPath
          ? `${parentPath.replace(/\/$/, '')}/${info.path!.replace(/^\/+/, '')}`
          : info.path!
      if (!path.startsWith('/'))
        throw new Error(`Relative OData aggregation path "${info.path}" requires a binding context.`)
      const parameters = { ...info.parameters } as NonNullable<Parameters<ODataModel['bindList']>[1]>
      const sorters = normalizeODataSorters(info.sorters ?? info.sorter)
      if (sorters.length) {
        parameters.$orderby = sorters.map(sorter => `${sorter.path} ${sorter.descending ? 'desc' : 'asc'}`).join(',')
        delete parameters.orderby
      }
      const filters = normalizeODataFilter(info.filters)
      if (filters !== undefined) {
        const filterExpression = serializeODataFilterInput(filters, model.version)
        const existingFilter = parameters.$filter ?? parameters.filter
        parameters.$filter = existingFilter && filterExpression
          ? `(${existingFilter}) and (${filterExpression})`
          : filterExpression ?? existingFilter
        delete parameters.filter
      }
      publishBinding(model.bindList(path, parameters))
      return
    }

    const bindList = model.bindList.bind(model)
    const bindNativeList = () => bindList(
      info.path!,
      parentContext?.getBoundContext?.() ?? parentContext,
      info.sorters ?? info.sorter,
      info.filters,
      info.parameters ?? {},
    )
    const pending = loadLegacyUi5ODataListAdapter(model)
    if (pending) {
      if (name === 'rows') {
        if (bindingValue.value) {
          bindingValue.value = undefined
          emit('update:binding', undefined)
        }
      }
      else {
        columnBindingValue.value = undefined
      }
      publish()
      return pending.then((legacy) => {
        if (aggregationBindings.get(name) !== active || generation !== bindingGeneration)
          return
        const binding = legacy.wrap(bindNativeList())
        legacy.initialize(binding)
        publishBinding(binding)
      })
    }
    const binding = bindNativeList()
    publishBinding(binding)
    if (active.binding === binding && getNativeUi5ODataVersion(model) === 2)
      active.stopNativeV2Refresh = initializeNativeUi5V2ListBinding(binding, () => model.getSizeLimit?.() ?? 100)
  }
  active.onChange = publish
  aggregationBindings.set(name, active)
  active.stopModelWatch = watch(
    () => [modelContext.getModel(modelName), modelContext.getBindingContext(modelName)] as const,
    bindToModel,
    { immediate: true, flush: 'sync' },
  )
  return api
}
function unbindAggregation(name: string, suppressReset = false) {
  const aggregation = ui5GridTableMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in ${api}`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" of ${api} is not supported!`)
  if (name !== 'rows' && name !== 'columns')
    throw new Error(`Aggregation "${name}" is not supported for binding on ${api}.`)
  const active = aggregationBindings.get(name)
  if (active) {
    disposeTableAggregationBinding(active)
    aggregationBindings.delete(name)
  }
  if (name === 'rows') {
    bindingValue.value = undefined
    unboundAggregations.add(name)
    emit('update:binding', undefined)
  }
  else {
    unbindColumns()
  }
  if (!suppressReset && name === 'columns')
    boundColumnDefinitions.value = []
  return api
}
function setDragDropConfig(configs: Ui5TableDragDropConfig[]) {
  dragDropConfigValues.value = [...configs]
  emit('update:dragDropConfig', [...dragDropConfigValues.value])
  return api
}
function getDragDropConfig() {
  return [...dragDropConfigValues.value]
}
function addDragDropConfig(config: Ui5TableDragDropConfig) {
  if (!dragDropConfigValues.value.includes(config))
    setDragDropConfig([...dragDropConfigValues.value, config])
  return api
}
function insertDragDropConfig(config: Ui5TableDragDropConfig, index: number) {
  const next = dragDropConfigValues.value.filter(item => item !== config)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index))), 0, config)
  setDragDropConfig(next)
  return api
}
function removeDragDropConfig(value: Ui5TableDragDropConfig | number) {
  const configs = dragDropConfigValues.value
  const index = typeof value === 'number' ? value : configs.indexOf(value)
  if (index < 0 || index >= configs.length)
    return undefined
  const [removed] = configs.slice(index, index + 1)
  setDragDropConfig([...configs.slice(0, index), ...configs.slice(index + 1)])
  return removed
}
function removeAllDragDropConfig() {
  const removed = getDragDropConfig()
  setDragDropConfig([])
  return removed
}
function indexOfDragDropConfig(config: Ui5TableDragDropConfig) {
  return dragDropConfigValues.value.indexOf(config)
}
function destroyDragDropConfig() {
  removeAllDragDropConfig()
  return api
}
function setPlugins(plugins: Ui5TablePluginAdapter[], notify = true) {
  const previous = pluginValues.value
  const next = [...plugins]
  for (const plugin of previous) {
    if (!next.includes(plugin))
      setPluginParent(plugin, null)
  }
  for (const plugin of next) {
    if (!previous.includes(plugin))
      setPluginParent(plugin, api)
  }
  pluginValues.value = next
  if (notify)
    emit('update:plugins', [...pluginValues.value])
  return api
}
function getPlugins() {
  return [...pluginValues.value]
}
function addPlugin(plugin: Ui5TablePluginAdapter) {
  if (!pluginValues.value.includes(plugin))
    setPlugins([...pluginValues.value, plugin])
  return api
}
function insertPlugin(plugin: Ui5TablePluginAdapter, index: number) {
  const next = pluginValues.value.filter(item => item !== plugin)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index))), 0, plugin)
  setPlugins(next)
  return api
}
function removePlugin(value: Ui5TablePluginAdapter | number) {
  const plugins = pluginValues.value
  const index = typeof value === 'number' ? value : plugins.indexOf(value)
  if (index < 0 || index >= plugins.length)
    return undefined
  const [removed] = plugins.slice(index, index + 1)
  setPlugins([...plugins.slice(0, index), ...plugins.slice(index + 1)])
  return removed
}
function removeAllPlugin() {
  const removed = getPlugins()
  setPlugins([])
  return removed
}
function destroyPlugin(notify = true) {
  const plugins = [...pluginValues.value]
  setPlugins([], notify)
  for (const plugin of plugins)
    plugin.destroy?.()
  return api
}
function updateContextMenuAggregation(current: Ui5TableContextMenu | null | undefined, value: Ui5TableContextMenu | null | undefined) {
  const next = value == null ? null : toRaw(value)
  if ((current == null ? null : toRaw(current)) === next)
    return next
  setDependentParent(current, null)
  setDependentParent(next, api)
  return next
}
function setContextMenu(value: Ui5TableContextMenu | null) {
  const next = updateContextMenuAggregation(contextMenuValue.value, value)
  if (toRaw(contextMenuValue.value) === next)
    return api
  contextMenuValue.value = next
  emit('update:contextMenu', next)
  return api
}
function getBusy() {
  return effectiveBusyValue.value
}
function getTooltip(): Ui5ElementTooltip {
  return tooltipValue.value ?? null
}
function getInterface() {
  return api
}
function getTooltip_AsString() {
  return getTooltipAsString(getTooltip())
}
function getTooltip_Text() {
  return getTooltipText(getTooltip())
}
function destroyTooltip() {
  const tooltip = getTooltip()
  setTooltipParent(tooltip, null)
  if (tooltip && typeof tooltip === 'object')
    tooltip.destroy?.()
  tooltipValue.value = undefined
  return api
}
function getContextMenu() {
  return contextMenuValue.value
}
function getPlugin(pluginType: string): Ui5TablePluginAdapter | undefined {
  if (!pluginType || !pluginType.startsWith('sap.ui.table.plugins.'))
    throw new Error('This method can only be used to get plugins of the sap.ui.table library')
  const plugins = getPluginAdapters()
  const plugin = plugins.find(candidate => dependentValues.value.includes(candidate) && (candidate.isA?.(pluginType) ?? candidate.type === pluginType))
    ?? plugins.find(candidate => pluginValues.value.includes(candidate) && (candidate.isA?.(pluginType) ?? candidate.type === pluginType))
  return plugin ? toRaw(plugin) : undefined
}
function getProperty(name: string) {
  if (name === 'busy')
    return effectiveBusyValue.value
  if (name === 'visible')
    return visibleValue.value
  if (name === 'blocked')
    return blockedValue.value
  if (name === 'fieldGroupIds')
    return getFieldGroupIds()
  if (name === 'busyIndicatorDelay')
    return busyIndicatorDelayValue.value
  if (name === 'busyIndicatorSize')
    return busyIndicatorSizeValue.value
  if (name === 'selectionMode')
    return getSelectionMode()
  if (name === 'selectedIndex')
    return selectedIndexPropertyValue.value
  if (name === 'firstVisibleRow')
    return firstVisibleRow.value
  if (name === 'visibleRowCount')
    return getVisibleRowCount()
  if (name === 'visibleRowCountMode')
    return visibleRowCountModeValue.value
  if (name === 'minAutoRowCount')
    return minAutoRowCountValue.value
  if (name === 'fixedRowCount')
    return fixedRowCountValue.value
  if (name === 'fixedBottomRowCount')
    return fixedBottomRowCountValue.value
  if (name === 'threshold')
    return thresholdValue.value
  if (name === 'scrollThreshold')
    return scrollThresholdValue.value
  if (name === 'navigationMode')
    return navigationModeValue.value
  if (name === 'enableGrouping')
    return enableGroupingValue.value
  if (name === 'fixedColumnCount')
    return fixedColumnCountValue.value
  if (name === 'rowActionCount')
    return rowActionCountValue.value
  if (name === 'showOverlay')
    return showOverlayValue.value
  if (name === 'enableBusyIndicator')
    return enableBusyIndicatorValue.value
  if (!ui5GridTableMetadata.getAllProperties()[name])
    throw new Error(`Property "${name}" does not exist in ${api.toString()}`)
  const value = (localProps as unknown as Record<string, unknown>)[name]
  const defaults = ui5GridTableMetadata.getPropertyDefaults()
  return value == null && Object.hasOwn(defaults, name) ? defaults[name] : value
}
function prop(name: string, value?: unknown) {
  const setting = ui5GridTableMetadata.getAllSettings()[name]
  if (!setting)
    return undefined
  const suffix = name[0]!.toUpperCase() + name.slice(1)
  const getter = (api as Record<string, unknown>)[`get${suffix}`]
  if (arguments.length === 1)
    return typeof getter === 'function' ? getter() : undefined
  const setter = (api as Record<string, unknown>)[`set${suffix}`]
  if (typeof setter !== 'function')
    return undefined
  return (setter as (value: unknown) => unknown).call(api, value)
}
function validateManagedTablePropertyValue(name: string, value: unknown) {
  const property = ui5GridTableMetadata.getAllProperties()[name]
  if (!property)
    throw new Error(`Property "${name}" does not exist in Element sap.ui.table.Table#${getId()}`)
  let next = value ?? ui5GridTableMetadata.getPropertyDefaults()[name]
  const invalid = () => {
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected ${property.type} for property "${name}" of Element sap.ui.table.Table#${getId()}`)
  }
  const enumValues = tablePropertyEnumValues[property.type]
  if (enumValues) {
    if (typeof next !== 'string' || !enumValues.includes(next))
      invalid()
  }
  else {
    switch (property.type) {
      case 'boolean':
        if (typeof next !== 'boolean')
          invalid()
        break
      case 'int':
        if (typeof next !== 'number' || (!Number.isNaN(next) && !Number.isInteger(next)))
          invalid()
        break
      case 'sap.ui.core.CSSSize':
        if (typeof next !== 'string' || !isUi5CssSize(next))
          invalid()
        break
      case 'string':
        if (next instanceof String)
          next = next.valueOf()
        else if (typeof next !== 'string')
          next = String(next)
        break
      case 'object':
        if (typeof next !== 'object' && typeof next !== 'function')
          invalid()
        break
    }
  }
  return next
}
function applyTableProperty(name: string, value: unknown) {
  switch (name) {
    case 'title': return setTitle(value as VNodeChild)
    case 'footer': return setFooter(value as VNodeChild)
    case 'noData': return setNoData(value as VNodeChild | null)
    case 'selectionMode': return setSelectionMode(value as Ui5TableSelectionMode)
    case 'selectedIndex': return setSelectedIndex(value as number)
    case 'firstVisibleRow': return setFirstVisibleRow(value as number)
    case 'visibleRowCount': return setVisibleRowCount(Number(value))
    case 'visibleRowCountMode': return setVisibleRowCountMode(value as Ui5TableVisibleRowCountMode)
    case 'showOverlay': return setShowOverlay(value as boolean | null | undefined)
    case 'visible': return setVisible(value as boolean | null | undefined)
    case 'blocked': return setBlocked(Boolean(value))
    case 'fieldGroupIds': return setFieldGroupIds(value as string[])
    case 'enableGrouping': return setEnableGrouping(value as boolean | null | undefined)
    case 'rowActionCount': return setRowActionCount(value)
    case 'threshold': return setThreshold(value as number | null | undefined)
    case 'scrollThreshold': return setScrollThreshold(value as number | null | undefined)
    case 'navigationMode': return setNavigationModeProperty(value)
    case 'minAutoRowCount': return setMinAutoRowCount(value)
    case 'fixedColumnCount': return setFixedColumnCount(value as number)
    case 'fixedRowCount': return setFixedRowCount(Number(value))
    case 'fixedBottomRowCount': return setFixedBottomRowCount(Number(value))
    case 'enableBusyIndicator': return setEnableBusyIndicator(value as boolean | null | undefined)
    case 'busyIndicatorDelay': return setBusyIndicatorDelay(Number(value))
    case 'busyIndicatorSize': return setBusyIndicatorSize(value as Ui5BusyIndicatorSize | null | undefined)
    case 'rowMode': return setRowMode(value as Ui5TableRowMode | Ui5TableRowModeType | null)
    case 'groupBy': return setGroupBy(value as string | Ui5TableColumnDefinition | undefined)
    case 'contextMenu': return setContextMenu(value as Ui5TableContextMenu | null)
    case 'busy': return setBusy(value as boolean | null | undefined)
    default: {
      const next = validateManagedTablePropertyValue(name, value)
      ;(localProps as unknown as Record<string, unknown>)[name] = next
      ;(emit as (event: string, payload: unknown) => void)(`update:${name}`, next)
      return api
    }
  }
}
function setProperty(name: string, value: unknown, _suppressInvalidate?: boolean) {
  if (!ui5GridTableMetadata.getAllProperties()[name])
    throw new Error(`Property "${name}" does not exist in Element sap.ui.table.Table#${getId()}`)
  let next = validateManagedTablePropertyValue(name, value)
  // Keep null internally for density-based automatic sizing while exposing the
  // OpenUI5-resolved integer default through the public property getter.
  if ((name === 'rowHeight' || name === 'columnHeaderHeight') && value == null)
    next = value
  const result = applyTableProperty(name, next)
  const binding = propertyBindings.get(name)
  if (!binding || binding.isUpdating || !binding.binding)
    return result
  const model = modelContext.getModel(binding.modelName) as (Ui5ModelInstance & { getDefaultBindingMode?: () => string }) | undefined
  const mode = binding.info.mode ?? binding.binding.getBindingMode?.() ?? model?.getDefaultBindingMode?.()
  if (mode === 'TwoWay') {
    if (binding.binding.setExternalValue)
      binding.binding.setExternalValue(getProperty(name))
    else
      binding.binding.setValue?.(getProperty(name))
  }
  return result
}
function getTableCustomDataKey(item: Ui5TableColumnCustomData) {
  return typeof item.getKey === 'function' ? item.getKey() : String(item.key ?? '')
}
function getTableCustomDataValue(item: Ui5TableColumnCustomData) {
  return typeof item.getValue === 'function' ? item.getValue() : item.value
}
function setTableAggregationParent(value: unknown, parent: unknown) {
  if (!value || typeof value !== 'object')
    return
  const child = value as { setParent?: (value: unknown) => unknown, setModel?: (model: object | null, name?: string) => unknown, setBindingContext?: (context: unknown, name?: string) => unknown }
  child.setParent?.(parent)
  if (parent === api) {
    for (const [name, model] of modelContext.getOwnModels()) {
      child.setModel?.(model, name)
      child.setBindingContext?.(modelContext.getBindingContext(name) ?? null, name)
    }
  }
}
function syncCustomDataDom() {
  const root = rootElement.value
  if (!root)
    return
  const next = new Map<string, string>()
  for (const item of customDataValues.value) {
    const key = getTableCustomDataKey(item)
    const value = getTableCustomDataValue(item)
    const writeToDom = typeof item.getWriteToDom === 'function' ? item.getWriteToDom() : item.writeToDom
    if (!writeToDom || typeof value !== 'string' || !/^[A-Z_][\w.-]*$/i.test(key) || key.startsWith('sap-ui'))
      continue
    next.set(`data-${key}`, value)
  }
  for (const name of writtenCustomDataAttributes) {
    if (!next.has(name))
      root.removeAttribute(name)
  }
  for (const [name, value] of next)
    root.setAttribute(name, value)
  writtenCustomDataAttributes = new Set(next.keys())
}
watch(customDataValues, syncCustomDataDom, { deep: true, flush: 'post' })
function getCustomData() {
  return [...customDataValues.value]
}
function addCustomData(item: Ui5TableColumnCustomData) {
  const next = getCustomData()
  const existingIndex = next.indexOf(item)
  if (existingIndex >= 0)
    next.splice(existingIndex, 1)
  else
    setTableAggregationParent(item, api)
  next.push(item)
  customDataValues.value = next
  return api
}
function insertCustomData(item: Ui5TableColumnCustomData, index: number) {
  const next = getCustomData()
  const existingIndex = next.indexOf(item)
  if (existingIndex >= 0)
    next.splice(existingIndex, 1)
  const position = Math.max(0, Math.min(next.length, Math.trunc(index)))
  next.splice(position, 0, item)
  setTableAggregationParent(item, api)
  customDataValues.value = next
  return api
}
function indexOfCustomData(item: Ui5TableColumnCustomData) {
  return customDataValues.value.indexOf(item)
}
function removeCustomData(value: Ui5TableColumnCustomData | number | string) {
  const next = getCustomData()
  const index = typeof value === 'number' ? value : typeof value === 'string' ? next.findIndex(item => getTableCustomDataKey(item) === value) : next.indexOf(value)
  if (!Number.isInteger(index) || index < 0 || index >= next.length)
    return null
  const [removed] = next.splice(index, 1)
  setTableAggregationParent(removed, null)
  customDataValues.value = next
  return removed ?? null
}
function removeAllCustomData() {
  const removed = getCustomData()
  removed.forEach(item => setTableAggregationParent(item, null))
  customDataValues.value = []
  return removed
}
function destroyTableAggregationChild(value: unknown) {
  if (value && typeof value === 'object' && typeof (value as { destroy?: unknown }).destroy === 'function')
    (value as { destroy: () => unknown }).destroy()
}
function destroyCustomData() {
  removeAllCustomData().forEach(destroyTableAggregationChild)
  return api
}
function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): Ui5GridTablePublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5GridTablePublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5GridTablePublicApi {
  if (args.length === 0)
    return Object.fromEntries(getCustomData().map(item => [getTableCustomDataKey(item), getTableCustomDataValue(item)]))
  if (args.length === 1 && args[0] === null) {
    destroyCustomData()
    return api
  }
  if (args.length === 1 && typeof args[0] === 'string') {
    const item = getCustomData().find(candidate => getTableCustomDataKey(candidate) === args[0])
    return item ? getTableCustomDataValue(item) : null
  }
  if (args.length === 1 && typeof args[0] === 'object') {
    for (const [key, value] of Object.entries(args[0] as Record<string, unknown>))
      data(key, value)
    return api
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    const [key, value, writeToDom] = args as [string, unknown, boolean?]
    const item = getCustomData().find(candidate => getTableCustomDataKey(candidate) === key)
    if (value === null) {
      if (item)
        destroyTableAggregationChild(removeCustomData(item))
    }
    else if (item) {
      if (item.setValue)
        item.setValue(value)
      else
        item.value = value
      if (item.setWriteToDom)
        item.setWriteToDom(Boolean(writeToDom))
      else
        item.writeToDom = Boolean(writeToDom)
      customDataValues.value = [...customDataValues.value]
    }
    else {
      let storedValue: unknown = value
      let storedWriteToDom: boolean = Boolean(writeToDom)
      const customDataItem: Ui5TableColumnCustomData = {
        key,
        value,
        writeToDom: storedWriteToDom,
        getKey: () => key,
        getValue: () => storedValue,
        setValue(next: unknown) {
          storedValue = next
          customDataItem.value = next
          return customDataItem
        },
        setWriteToDom(next: boolean) {
          storedWriteToDom = next
          customDataItem.writeToDom = next
          return customDataItem
        },
        destroy() { customDataItem.destroyed = true },
      }
      addCustomData(customDataItem)
    }
    return api
  }
  if (args.length > 3)
    throw new TypeError('data() accepts between zero and three arguments.')
  throw new TypeError('data() expects a key, a key/value map, or null.')
}
function getLayoutData() {
  return layoutDataValue.value
}
function setLayoutData(value: unknown) {
  if (layoutDataValue.value !== value) {
    setTableAggregationParent(layoutDataValue.value, null)
    layoutDataValue.value = value
    setTableAggregationParent(value, api)
  }
  return api
}
function destroyLayoutData() {
  const current = getLayoutData()
  setLayoutData(null)
  destroyTableAggregationChild(current)
  return api
}
function getFieldHelpDisplay() {
  return fieldHelpDisplayValue.value
}
function setFieldHelpDisplay(value: unknown) {
  if (fieldHelpDisplayValue.value !== value) {
    setTableAggregationParent(fieldHelpDisplayValue.value, null)
    fieldHelpDisplayValue.value = value
    setTableAggregationParent(value, api)
  }
  return api
}
function findAggregatedObjects(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  const result: unknown[] = []
  const visited = new Set<unknown>()
  const visit = (parent: unknown) => {
    if (visited.has(parent) || !parent || typeof parent !== 'object')
      return
    visited.add(parent)
    const element = parent as { getMetadata?: () => { getAllAggregations?: () => Record<string, unknown>, getAllPrivateAggregations?: () => Record<string, unknown> }, getAggregation?: (name: string) => unknown, getBindingInfo?: (name: string) => Ui5BindingInfo | undefined }
    const metadata = element.getMetadata?.()
    const names = new Set([
      ...Object.keys(metadata?.getAllAggregations?.() ?? {}),
      ...Object.keys(metadata?.getAllPrivateAggregations?.() ?? {}),
    ])
    for (const name of names) {
      const values = element.getAggregation?.(name)
      const children = Array.isArray(values) ? values : values == null ? [] : [values]
      for (const child of children) {
        if (condition?.(child) ?? true)
          result.push(child)
        if (recursive)
          visit(child)
      }
      if (includeBindingTemplates) {
        const template = (element.getBindingInfo?.(name) as (Ui5BindingInfo & { template?: unknown }) | undefined)?.template
        if (template != null) {
          if (condition?.(template) ?? true)
            result.push(template)
          if (recursive)
            visit(template)
        }
      }
    }
  }
  visit(api)
  return result
}
function findElements(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (settings == null || Object.keys(settings).length === 0)
    return api
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    if (name === 'models') {
      if (!value || typeof value !== 'object')
        throw new TypeError('models must be a simple object')
      for (const [modelName, model] of Object.entries(value as Record<string, Ui5ModelInstance | null>))
        setModel(model, modelName === 'undefined' ? undefined : modelName)
      continue
    }
    if (name === 'bindingContexts') {
      if (!value || typeof value !== 'object')
        throw new TypeError('bindingContexts must be a simple object')
      for (const [modelName, context] of Object.entries(value as Record<string, Ui5ModelBindingContext | null>))
        setBindingContext(context, modelName === 'undefined' ? undefined : modelName)
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (typeof value === 'object' && value !== null && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value as Record<string, Ui5BindingInput>))
          bindObject({ ...(typeof binding === 'string' ? { path: binding } : binding), model: modelName === 'undefined' ? undefined : modelName })
      }
      else {
        throw new TypeError('objectBindings must be a string or simple object')
      }
      continue
    }
    if (ui5GridTableMetadata.getAllProperties()[name]) {
      setProperty(name, value)
      continue
    }
    const aggregation = ui5GridTableMetadata.getAllAggregations()[name] ?? ui5GridTableMetadata.getAllPrivateAggregations()[name]
    if (aggregation) {
      if (aggregation.multiple) {
        const addAll = (entries: unknown[]) => entries.forEach(entry => Array.isArray(entry) ? addAll(entry) : addAggregation(name, entry))
        if (Array.isArray(value))
          addAll(value)
        else if (value != null)
          addAggregation(name, value)
      }
      else {
        setAggregation(name, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    if (ui5GridTableMetadata.getAllAssociations()[name]) {
      setAssociation(name, value as string | string[] | null)
      continue
    }
    if (ui5GridTableMetadata.getAllEvents()[name]) {
      const handlers = typeof value === 'function' ? [[value]] : Array.isArray(value) && Array.isArray(value[0]) ? value : [value]
      for (const entry of handlers) {
        const args = Array.isArray(entry) ? entry : [entry]
        if (args.length === 1)
          attachTableEvent(name, [args[0]])
        else if (args.length === 2)
          attachTableEvent(name, [args[0], args[1]])
        else
          attachTableEvent(name, [args[0], args[1], args[2]])
      }
      continue
    }
    if (!ui5GridTableMetadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${ui5GridTableMetadata.getName()}'`)
  }
  return api
}
function getAggregation(name: string, defaultForCreation?: unknown): unknown {
  switch (name) {
    case 'rows': return getRows()
    case 'columns': return getColumns()
    case 'title': return titleValue.value
    case 'footer': return footerValue.value
    case 'noData': return noDataValue.value
    case 'tooltip': return getTooltip()
    case 'rowMode': return getRowMode()
    case 'contextMenu': return contextMenuValue.value
    case 'groupHeaderRowContextMenu': return getGroupHeaderRowContextMenu()
    case 'creationRow': return getCreationRow()
    case 'rowActionTemplate': return getRowActionTemplate()
    case 'rowSettingsTemplate': return getRowSettingsTemplate()
    case 'toolbar': return getToolbar()
    case 'extension': return getExtension()
    case 'plugins': return getPlugins()
    case 'dependents': return getDependents()
    case 'dragDropConfig': return getDragDropConfig()
    case 'customData': return getCustomData()
    case 'layoutData': return getLayoutData()
    case 'fieldHelpDisplay': return getFieldHelpDisplay()
    default: return defaultForCreation || null
  }
}
function validateAggregationCardinality(name: string, multiple: boolean) {
  const aggregation = ui5GridTableMetadata.getAllAggregations()[name] ?? ui5GridTableMetadata.getAllPrivateAggregations()[name]
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in Element sap.ui.table.Table#${getId()}`)
  if (aggregation.multiple !== multiple) {
    throw new Error(`Aggregation '${name}' of Element sap.ui.table.Table#${getId()} used with wrong cardinality (declared as ${aggregation.multiple ? '0..n' : '0..1'})`)
  }
}
function setAggregation(name: string, value: unknown, _suppressInvalidate?: boolean) {
  validateAggregationCardinality(name, false)
  switch (name) {
    case 'title': return setTitle(value as VNodeChild)
    case 'footer': return setFooter(value as VNodeChild)
    case 'toolbar': return setToolbar(value as VNodeChild | null)
    case 'extension': return setExtension(value as VNodeChild | VNodeChild[] | null)
    case 'noData': return setNoData(value as VNodeChild | null)
    case 'tooltip': return setTooltip(value as Ui5ElementTooltip)
    case 'rowMode': return setRowMode(value as Ui5TableRowMode | Ui5TableRowModeType | null)
    case 'contextMenu': return setContextMenu(value as Ui5TableContextMenu | null)
    case 'groupHeaderRowContextMenu': return setGroupHeaderRowContextMenu(value as Ui5TableContextMenu | null)
    case 'layoutData': return setLayoutData(value)
    case 'fieldHelpDisplay': return setFieldHelpDisplay(value)
    case 'creationRow': return setCreationRow(value as VNodeChild | null)
    case 'rowActionTemplate': return setRowActionTemplate(value as Ui5TableRowActionTemplate | null)
    case 'rowSettingsTemplate': return setRowSettingsTemplate(value as Ui5TableRowSettingsTemplate | null)
    default: return api
  }
}
function addAggregation(name: string, value: unknown, _suppressInvalidate?: boolean) {
  if (!value)
    return api
  validateAggregationCardinality(name, true)
  if (name === 'rows')
    return addRow(value as DataRow)
  if (name === 'columns')
    return addColumn(value as Ui5TableColumnDefinition)
  if (name === 'extension')
    return addExtension(value as VNodeChild)
  if (name === 'plugin' || name === 'plugins')
    return addPlugin(value as Ui5TablePluginAdapter)
  if (name === 'dependents')
    return addDependent(value)
  if (name === 'dragDropConfig')
    return addDragDropConfig(value as Ui5TableDragDropConfig)
  if (name === 'customData')
    return addCustomData(value as Ui5TableColumnCustomData)
  if (name === 'layoutData')
    return setLayoutData(value)
  if (name === 'fieldHelpDisplay')
    return setFieldHelpDisplay(value)
  return api
}
function insertAggregation(name: string, value: unknown, index: number, _suppressInvalidate?: boolean) {
  if (!value)
    return api
  validateAggregationCardinality(name, true)
  if (name === 'rows')
    return insertRow(value as DataRow, index)
  if (name === 'columns')
    return insertColumn(value as Ui5TableColumnDefinition, index)
  if (name === 'extension')
    return insertExtension(value as VNodeChild, index)
  if (name === 'plugin' || name === 'plugins')
    return insertPlugin(value as Ui5TablePluginAdapter, index)
  if (name === 'dependents')
    return addDependent(value, index)
  if (name === 'dragDropConfig')
    return insertDragDropConfig(value as Ui5TableDragDropConfig, index)
  if (name === 'customData')
    return insertCustomData(value as Ui5TableColumnCustomData, index)
  return api
}
function removeAggregation(name: string, value: unknown, _suppressInvalidate?: boolean) {
  if (name === 'rows')
    return removeRow(value as number | DataRow)
  if (name === 'columns')
    return removeColumn(value as ColumnRef)
  if (name === 'extension')
    return removeExtension(value as VNodeChild | number)
  if (name === 'plugin' || name === 'plugins')
    return removePlugin(value as number | Ui5TablePluginAdapter)
  if (name === 'dependents')
    return removeDependent(value)
  if (name === 'dragDropConfig')
    return removeDragDropConfig(value as number | Ui5TableDragDropConfig)
  if (name === 'customData')
    return removeCustomData(value as number | string | Ui5TableColumnCustomData)
  return null
}
function removeAllAggregation(name: string, _suppressInvalidate?: boolean) {
  if (name === 'rows')
    return removeAllRows()
  if (name === 'columns')
    return removeAllColumns()
  if (name === 'plugin' || name === 'plugins')
    return removeAllPlugin()
  if (name === 'dragDropConfig')
    return removeAllDragDropConfig()
  if (name === 'extension')
    return removeAllExtension()
  if (name === 'plugins')
    return removeAllPlugin()
  if (name === 'dependents')
    return removeAllDependents()
  if (name === 'customData')
    return removeAllCustomData()
  if (name === 'layoutData') {
    throw new Error(`Aggregation "${name}" of Element sap.ui.table.Table#${getId()} is not multiple; use setAggregation`)
  }
  if (name === 'fieldHelpDisplay') {
    throw new Error(`Aggregation "${name}" of Element sap.ui.table.Table#${getId()} is not multiple; use setAggregation`)
  }
  return []
}
function destroyAggregation(name: string, _suppressInvalidate?: boolean) {
  if (name === 'rowMode')
    return destroyRowMode()
  if (name === 'creationRow')
    return destroyCreationRow()
  if (name === 'rowActionTemplate')
    return destroyRowActionTemplate()
  if (name === 'rowSettingsTemplate')
    return destroyRowSettingsTemplate()
  if (name === 'title')
    return destroyTitle()
  if (name === 'tooltip')
    return destroyTooltip()
  if (name === 'footer')
    return destroyFooter()
  if (name === 'toolbar')
    return destroyToolbar()
  if (name === 'extension')
    return destroyExtension()
  if (name === 'noData')
    return destroyNoData()
  if (name === 'contextMenu')
    return destroyContextMenu()
  if (name === 'groupHeaderRowContextMenu')
    return destroyGroupHeaderRowContextMenu()
  if (name === 'dragDropConfig')
    return destroyDragDropConfig()
  if (name === 'plugin' || name === 'plugins')
    return destroyPlugin()
  if (name === 'dependents')
    return destroyDependents()
  if (name === 'customData')
    return destroyCustomData()
  if (name === 'layoutData')
    return destroyLayoutData()
  if (name === 'fieldHelpDisplay') {
    const current = getFieldHelpDisplay()
    setFieldHelpDisplay(null)
    destroyTableAggregationChild(current)
    return api
  }
  removeAllAggregation(name)
  return api
}
function getAssociation(name: string, defaultForCreation?: string | string[] | null) {
  let associationValue: unknown
  if (name === 'groupBy')
    associationValue = groupByValue.value
  else if (name === 'ariaLabelledBy')
    associationValue = [...localProps.ariaLabelledBy]
  else
    return undefined

  const empty = associationValue == null || (Array.isArray(associationValue) && associationValue.length === 0)
  if (empty && defaultForCreation !== undefined) {
    setAssociation(name, defaultForCreation)
    return defaultForCreation
  }
  if (empty)
    return null
  return associationValue
}
function setAssociation(name: string, value: string | Ui5TableColumnDefinition | string[] | null, _suppressInvalidate?: boolean) {
  if (name === 'groupBy')
    return setGroupBy(value as string | Ui5TableColumnDefinition | undefined)
  if (name === 'ariaLabelledBy') {
    localProps.ariaLabelledBy = Array.isArray(value) ? [...value] : typeof value === 'string' ? [value] : []
    ;(emit as (event: string, payload: unknown) => void)('update:ariaLabelledBy', localProps.ariaLabelledBy)
  }
  return api
}
function getAssociationIds(name: string): string[] | undefined {
  if (name === 'ariaLabelledBy')
    return [...localProps.ariaLabelledBy]
  return undefined
}
function addAssociation(name: string, value: string | { getId: () => string }, _suppressInvalidate?: boolean) {
  const ids = getAssociationIds(name)
  if (!ids)
    throw new Error(`Association "${name}" is not a multiple association of Element sap.ui.table.Table#${getId()}`)
  const id = typeof value === 'string' ? value : value?.getId?.()
  if (typeof id !== 'string')
    throw new TypeError('addAssociation(): sId must be a string or a managed object')
  setAssociation(name, [...ids, id])
  return api
}
function removeAssociation(name: string, value: string | number | { getId: () => string }, _suppressInvalidate?: boolean) {
  const ids = getAssociationIds(name)
  if (!ids)
    return null
  const lookup = typeof value === 'object' ? value?.getId?.() : value
  const index = typeof lookup === 'number' ? lookup : ids.indexOf(lookup)
  if (!Number.isInteger(index) || index < 0 || index >= ids.length)
    return null
  const [removed] = ids.splice(index, 1)
  setAssociation(name, ids)
  return removed ?? null
}
function removeAllAssociation(name: string, _suppressInvalidate?: boolean) {
  const ids = getAssociationIds(name)
  if (!ids)
    return []
  if (ids.length)
    setAssociation(name, [])
  return ids
}
function addAriaLabelledBy(id: string) {
  if (!localProps.ariaLabelledBy.includes(id))
    setAssociation('ariaLabelledBy', [...localProps.ariaLabelledBy, id])
  return api
}
function removeAriaLabelledBy(value: string | number) {
  const ids = localProps.ariaLabelledBy
  const index = typeof value === 'number' ? value : ids.indexOf(value)
  if (index < 0 || index >= ids.length)
    return undefined
  const [removed] = ids.slice(index, index + 1)
  setAssociation('ariaLabelledBy', [...ids.slice(0, index), ...ids.slice(index + 1)])
  return removed
}
function removeAllAriaLabelledBy() {
  const removed = [...localProps.ariaLabelledBy]
  setAssociation('ariaLabelledBy', [])
  return removed
}
function getAriaLabelledBy() {
  return [...localProps.ariaLabelledBy]
}

const rootElement = ref<HTMLElement | null>(null)
const exposedApiRef: { current?: Record<string, unknown> } = {}
const styleClassApi = createUi5ControlStyleClassApi(
  () => customStyleClasses.value,
  value => customStyleClasses.value = value,
  () => rootElement.value,
  () => exposedApiRef.current!,
)
function getTableRootElement() {
  return rootElement.value
}
let densityObserver: MutationObserver | undefined
let blockedChildrenObserver: MutationObserver | undefined
let blockedArrowNavigation = false
function syncBlockedChildren() {
  const root = rootElement.value
  if (!root || (blockedValue.value && blockedArrowNavigation))
    return
  for (const child of Array.from(root.children)) {
    if (child === blockedLayerElement.value || child.classList.contains('ui5-grid-table-busy'))
      continue
    if (child instanceof HTMLElement)
      child.inert = blockedValue.value || (busyInteractionBlocked.value && child.classList.contains('sapUiTableCnt'))
  }
}
onMounted(() => {
  syncBlockedChildren()
  const root = rootElement.value
  if (root && typeof MutationObserver !== 'undefined') {
    blockedChildrenObserver = new MutationObserver(syncBlockedChildren)
    blockedChildrenObserver.observe(root, { childList: true })
  }
})
onMounted(syncCustomDataDom)
onUpdated(syncCustomDataDom)
onMounted(syncNativeEventHandlers)
onUpdated(syncNativeEventHandlers)
onUpdated(syncBlockedChildren)
function measureHeaderArea() {
  if (localProps.columnHeaderHeight && localProps.columnHeaderHeight > 0)
    return
  const rows = rootElement.value?.querySelectorAll<HTMLElement>('.sapUiTableColHdrTr')
  const height = rows ? [...rows].reduce((total, row) => total + row.getBoundingClientRect().height, 0) : 0
  if (Math.abs(height - measuredHeaderAreaHeight.value) > 0.5)
    measuredHeaderAreaHeight.value = height
}
function syncGridTableDensity() {
  const density = detectGridTableDensity(rootElement.value)
  if (density !== tableDensity.value)
    tableDensity.value = density
  const implicit = !hasGridTableDensityClass(rootElement.value)
  if (implicit !== implicitDensity.value)
    implicitDensity.value = implicit
}
function getId() {
  return tableDomId.value
}
let gridTableCloneSequence = 0
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!componentInstance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')

  const { cloneChildren = true, cloneBindings = true, ...cloneOptions } = options
  const clonedProps = {
    ...localProps,
    ...cloneOptions,
    id: `${getId()}-${idSuffix || `clone-${++gridTableCloneSequence}`}`,
    rows: localProps.rows ? [...localProps.rows] : localProps.rows,
    columnDefinitions: localProps.columnDefinitions.map(column => ({ ...column })),
    ariaLabelledBy: [...localProps.ariaLabelledBy],
    plugins: [...localProps.plugins],
    dragDropConfig: [...localProps.dragDropConfig],
    rowMode: localProps.rowMode && typeof localProps.rowMode === 'object' ? { ...localProps.rowMode } : localProps.rowMode,
  }
  if (!cloneChildren) {
    clonedProps.columnDefinitions = []
    clonedProps.title = null
    clonedProps.footer = null
    clonedProps.toolbar = null
    clonedProps.extension = null
    clonedProps.noData = null
    clonedProps.creationRow = null
    clonedProps.rowActionTemplate = null
    clonedProps.rowSettingsTemplate = null
    clonedProps.contextMenu = undefined
    clonedProps.groupHeaderRowContextMenu = undefined
    clonedProps.plugins = []
    clonedProps.groupBy = null
    clonedProps.ariaLabelledBy = []
  }
  if (!cloneBindings) {
    Object.assign(clonedProps, { binding: undefined, rowsPath: undefined })
  }
  return h(componentInstance.type, clonedProps, cloneChildren ? slots : undefined)
}
function getIdForLabel() {
  return getId()
}
function getOriginInfo(_propertyName?: string) {
  return null
}
function getParent() {
  const parent = componentInstance?.parent?.exposed as { getMetadata?: unknown } | null | undefined
  return parent && typeof parent.getMetadata === 'function' ? parent : null
}
function getDomRef() {
  return rootElement.value
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  let target: Element | null
  if (typeof reference === 'string') {
    target = typeof document === 'undefined' ? null : document.getElementById(reference)
  }
  else if (typeof reference === 'object' && reference !== null && 'getDomRef' in reference && typeof reference.getDomRef === 'function') {
    target = reference.getDomRef()
  }
  else {
    target = reference as Element
  }

  const root = rootElement.value
  if (!target || !root)
    throw new Error(`placeAt() requires a mounted table and an existing DOM target for Element sap.ui.table.Table#${getId()}`)
  if (target === root || root.contains(target))
    throw new Error(`placeAt() target must not be the table or its descendant for Element sap.ui.table.Table#${getId()}`)

  void nextTick(() => {
    const placedRoot = rootElement.value
    if (!placedRoot)
      return
    if (position === 'only') {
      for (const child of [...target.children]) {
        if (child !== placedRoot)
          child.remove()
      }
      target.appendChild(placedRoot)
    }
    else if (position === 'first') {
      target.insertBefore(placedRoot, [...target.children].find(child => child !== placedRoot) ?? null)
    }
    else if (typeof position === 'number' && Number.isInteger(position)) {
      const siblings = [...target.children].filter(child => child !== placedRoot)
      target.insertBefore(placedRoot, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
    }
    else {
      target.appendChild(placedRoot)
    }
  })
  return api
}
function isFocusable() {
  const target = getFocusDomRef()
  if (!target || (target.tabIndex < 0 && !target.hasAttribute('tabindex')) || typeof window === 'undefined')
    return false
  const rect = target.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0 || rect.right <= 0 || rect.bottom <= 0 || rect.left >= window.innerWidth || rect.top >= window.innerHeight)
    return false
  let current: HTMLElement | null = target
  while (current) {
    const style = window.getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden')
      return false
    current = current.parentElement
  }
  return true
}
function syncNativeEventHandlers() {
  const root = rootElement.value
  const registrations = [...browserEventHandlers, ...eventDelegates.flatMap(entry => entry.handlers)]
  for (const registration of registrations) {
    if (registration.attachedTo === root)
      continue
    registration.attachedTo?.removeEventListener(registration.eventType, registration.handler)
    if (root) {
      root.addEventListener(registration.eventType, registration.handler)
      registration.attachedTo = root
    }
    else {
      registration.attachedTo = undefined
    }
  }
}
function clearNativeEventHandlers() {
  for (const registration of [...browserEventHandlers, ...eventDelegates.flatMap(entry => entry.handlers)]) {
    registration.attachedTo?.removeEventListener(registration.eventType, registration.handler)
    registration.attachedTo = undefined
  }
}
function attachBrowserEvent(eventTypes: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventTypes !== 'string' || typeof handler !== 'function')
    return api
  const context = listener || api
  for (const eventType of eventTypes.trim().split(/\s+/).filter(Boolean)) {
    const registration: NativeEventRegistration & { originalHandler: (...args: never[]) => unknown, listener: unknown } = {
      eventType,
      originalHandler: handler,
      listener: context,
      handler: event => handler.call(context, event),
    }
    browserEventHandlers.push(registration)
  }
  syncNativeEventHandlers()
  return api
}
function detachBrowserEvent(eventTypes: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventTypes !== 'string' || typeof handler !== 'function')
    return api
  const context = listener || api
  const types = new Set(eventTypes.trim().split(/\s+/).filter(Boolean))
  for (let index = browserEventHandlers.length - 1; index >= 0; index--) {
    const registration = browserEventHandlers[index]!
    if (types.has(registration.eventType) && registration.originalHandler === handler && registration.listener === context) {
      registration.attachedTo?.removeEventListener(registration.eventType, registration.handler)
      browserEventHandlers.splice(index, 1)
    }
  }
  return api
}
function addEventDelegate(delegate: Record<string, unknown>, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('Event delegate must be an object.')
  const context = listener ?? delegate
  const handlers: NativeEventRegistration[] = []
  for (const [methodName, method] of Object.entries(delegate)) {
    if (typeof method !== 'function' || !/^on[a-z]/i.test(methodName))
      continue
    const eventName = methodName.slice(2)
    if (/^(?:before|after)Rendering$/i.test(eventName))
      continue
    const eventType = `${eventName[0]!.toLowerCase()}${eventName.slice(1)}`
    handlers.push({
      eventType,
      handler: event => (method as (event: Event) => unknown).call(context, event),
    })
  }
  eventDelegates.push({ delegate, listener: context, handlers })
  syncNativeEventHandlers()
  return api
}
function removeEventDelegate(delegate: Record<string, unknown>) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    const entry = eventDelegates[index]
    if (entry?.delegate === delegate) {
      for (const registration of entry.handlers) {
        registration.attachedTo?.removeEventListener(registration.eventType, registration.handler)
        registration.attachedTo = undefined
      }
      eventDelegates.splice(index, 1)
    }
  }
  syncNativeEventHandlers()
  return api
}
function allowTextSelection(allow: boolean) {
  allowTextSelectionValue.value = Boolean(allow)
  return api
}
function onSelectStart(event: Event) {
  if (!allowTextSelectionValue.value)
    event.preventDefault()
}
function getFocusDomRef(focusInfo?: Ui5TableFocusInfo) {
  const root = rootElement.value
  if (!root)
    return null

  if (blockedValue.value)
    return blockedLayerElement.value
  if (busyIndicatorVisible.value)
    return root.querySelector<HTMLElement>('.ui5-grid-table-busy')

  if (showOverlayValue.value)
    return root.querySelector<HTMLElement>('.sapUiTableOverlayArea')

  if (displayRows.value.length === 0 && localProps.showNoData && !noDataDisabled.value)
    return root.querySelector<HTMLElement>('.sapUiTableCtrlEmpty')

  if (localProps.columnHeaderVisible && isUi5Message(focusInfo?.targetInfo))
    return root.querySelector<HTMLElement>('.sapUiTableHeaderDataCell')

  const activeElement = root.ownerDocument.activeElement
  if (activeElement instanceof HTMLElement && root.contains(activeElement)) {
    const activeCell = activeElement.closest<HTMLElement>('.sapUiTableCell')
    if (activeCell)
      return activeCell
  }

  return root.querySelector<HTMLElement>('.sapUiTableCell[tabindex="0"]')
    ?? (localProps.columnHeaderVisible ? root.querySelector<HTMLElement>('.sapUiTableHeaderDataCell') : null)
    ?? root.querySelector<HTMLElement>('.sapUiTableDataCell')
    ?? root
}
function isUi5Message(value: unknown): boolean {
  if (!value || typeof value !== 'object')
    return false
  const message = value as { isA?: (type: string) => boolean, getMetadata?: () => { getName?: () => string } }
  if (message.isA?.('sap.ui.core.message.Message'))
    return true
  return message.getMetadata?.().getName?.() === 'sap.ui.core.message.Message'
}
function onFocusFail(event: Event) {
  handleUi5FocusFail(event, rootElement.value)
}
type InteractiveResizerMenuAction = 'rowUp' | 'rowDown' | 'minimize' | 'maximize'
const interactiveResizerElement = ref<HTMLElement | null>(null)
const interactiveResizerDragging = ref(false)
const interactiveResizerStartY = ref(0)
const interactiveResizerStartRowCount = ref(0)
const interactiveResizerAnnouncement = ref('')
let interactiveResizerAnnouncementTimer: ReturnType<typeof setTimeout> | undefined
const interactiveResizerMenuVisible = ref(false)
const interactiveResizerMenuPosition = ref({ left: 0, top: 0 })
const interactiveResizerMenuItems = computed<Array<{ action: InteractiveResizerMenuAction, label: string, shortcut: string }>>(() => [
  { action: 'rowUp', label: gridTableMessages.value.TBL_RSZ_ROW_UP, shortcut: gridTableMessages.value.TBL_RSZ_ROW_UP_SHORTCUT },
  { action: 'rowDown', label: gridTableMessages.value.TBL_RSZ_ROW_DOWN, shortcut: gridTableMessages.value.TBL_RSZ_ROW_DOWN_SHORTCUT },
  { action: 'minimize', label: gridTableMessages.value.TBL_RSZ_MINIMIZE, shortcut: gridTableMessages.value.TBL_RSZ_MINIMIZE_SHORTCUT },
  { action: 'maximize', label: gridTableMessages.value.TBL_RSZ_MAXIMIZE, shortcut: gridTableMessages.value.TBL_RSZ_MAXIMIZE_SHORTCUT },
])
function refreshInteractiveMaxRowCount() {
  if (!interactiveRowMode.value)
    return
  const rowHeight = Math.max(1, effectiveRowHeight.value)
  const minCount = interactiveMinRowCount.value
  const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight
  const root = rootElement.value
  const tableArea = root?.querySelector<HTMLElement>('.ui5-grid-table-scroll')
  const tableHeight = root?.getBoundingClientRect().height ?? 0
  const tableAreaHeight = tableArea?.getBoundingClientRect().height ?? 0
  const headerHeight = effectiveHeaderAreaHeight.value
  const rowAreaHeight = Math.max(0, tableAreaHeight - headerHeight - 17)
  const availableHeight = viewportHeight - tableHeight + rowAreaHeight
  const fallbackCount = Math.floor(viewportHeight / rowHeight)
  const measuredCount = tableHeight > 0 || tableAreaHeight > 0
    ? Math.floor(Math.max(0, availableHeight) / rowHeight)
    : fallbackCount
  interactiveViewportMaxRowCount.value = Math.max(minCount, measuredCount)
}
function setInteractiveRowCount(count: number) {
  const next = Math.max(interactiveMinRowCount.value, Math.trunc(count))
  if (next === visibleRowCount.value)
    return
  if (rowModeValue.value?.type === 'Interactive')
    interactiveRowCountOverride.value = next
  else
    setVisibleRowCount(next)
  interactiveResizerAnnouncement.value = ''
  if (interactiveResizerAnnouncementTimer)
    clearTimeout(interactiveResizerAnnouncementTimer)
  interactiveResizerAnnouncement.value = gridTableMessages.value.TBL_RSZ_RESIZED.replace('{0}', String(next))
  interactiveResizerAnnouncementTimer = setTimeout(() => {
    interactiveResizerAnnouncement.value = ''
    interactiveResizerAnnouncementTimer = undefined
  }, 3000)
  setFirstVisibleRow(firstVisibleRow.value)
  void nextTick(refreshInteractiveMaxRowCount)
}
function onInteractiveResizerPointerDown(event: PointerEvent) {
  if (event.button !== 0 || !interactiveRowMode.value)
    return
  event.preventDefault()
  interactiveResizerDragging.value = true
  interactiveResizerStartY.value = event.clientY
  interactiveResizerStartRowCount.value = visibleRowCount.value
  setInteractiveResizerDragOffset(0)
  const target = event.currentTarget as HTMLElement
  if (target.setPointerCapture && event.pointerId !== undefined)
    target.setPointerCapture(event.pointerId)
}
// The drag offset moves the handle on every pointermove, so it is written straight to the
// element instead of through reactive state (which would re-render the whole table per event).
function setInteractiveResizerDragOffset(offset: number) {
  if (interactiveResizerElement.value)
    interactiveResizerElement.value.style.top = offset ? `${offset}px` : ''
}
function onInteractiveResizerPointerMove(event: PointerEvent) {
  if (interactiveResizerDragging.value)
    setInteractiveResizerDragOffset(event.clientY - interactiveResizerStartY.value)
}
function endInteractiveResizerDrag(event: PointerEvent, apply: boolean) {
  if (!interactiveResizerDragging.value)
    return
  const delta = event.clientY - interactiveResizerStartY.value
  const maxCount = interactiveMaxRowCount.value
  if (apply) {
    let next = Math.max(interactiveMinRowCount.value, interactiveResizerStartRowCount.value + Math.floor(delta / Math.max(1, effectiveRowHeight.value)))
    if (maxCount > 0)
      next = Math.min(next, maxCount)
    setInteractiveRowCount(next)
  }
  interactiveResizerDragging.value = false
  setInteractiveResizerDragOffset(0)
  const target = event.currentTarget as HTMLElement
  if (target.releasePointerCapture && event.pointerId !== undefined && target.hasPointerCapture?.(event.pointerId))
    target.releasePointerCapture(event.pointerId)
}
function onInteractiveResizerPointerUp(event: PointerEvent) {
  endInteractiveResizerDrag(event, true)
}
function onInteractiveResizerPointerCancel(event: PointerEvent) {
  endInteractiveResizerDrag(event, false)
}
function onInteractiveResizerKeydown(event: KeyboardEvent) {
  const count = visibleRowCount.value
  switch (event.key) {
    case 'ArrowUp':
      event.preventDefault()
      setInteractiveRowCount(Math.max(count - 1, interactiveMinRowCount.value))
      break
    case 'ArrowDown':
      event.preventDefault()
      setInteractiveRowCount(Math.min(count + 1, interactiveMaxRowCount.value))
      break
    case 'Home':
      event.preventDefault()
      setInteractiveRowCount(interactiveMinRowCount.value)
      break
    case 'End':
      event.preventDefault()
      setInteractiveRowCount(interactiveMaxRowCount.value)
      break
    case 'ContextMenu':
      event.preventDefault()
      openInteractiveResizerMenu()
      break
    case 'F10':
      if (event.shiftKey) {
        event.preventDefault()
        openInteractiveResizerMenu()
      }
      break
  }
}
function onInteractiveResizerDoubleClick() {
  const count = visibleRowCount.value
  const configuredCount = Math.max(interactiveMinRowCount.value, Math.trunc(rowModeValue.value?.type === 'Interactive' ? rowModeValue.value.rowCount ?? 10 : localProps.visibleRowCount))
  setInteractiveRowCount(count === interactiveMaxRowCount.value
    ? interactiveMinRowCount.value
    : count === interactiveMinRowCount.value ? configuredCount : interactiveMaxRowCount.value)
}
function openInteractiveResizerMenu(position?: { left: number, top: number }) {
  const handleRect = interactiveResizerElement.value?.getBoundingClientRect()
  interactiveResizerMenuPosition.value = position ?? {
    left: handleRect?.left ?? 0,
    top: handleRect?.bottom ?? 0,
  }
  interactiveResizerMenuVisible.value = true
  void nextTick(() => rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-row-resizer-menu [role="menuitem"]')?.focus())
}
function onInteractiveResizerContextMenu(event: MouseEvent) {
  event.preventDefault()
  openInteractiveResizerMenu({ left: event.clientX, top: event.clientY })
}
function closeInteractiveResizerMenu(returnFocus = false) {
  interactiveResizerMenuVisible.value = false
  if (returnFocus)
    void nextTick(() => interactiveResizerElement.value?.focus())
}
function focusAdjacentTabbableElement(source: HTMLElement, backwards: boolean) {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>('a[href], area[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'))
    .filter((element) => {
      if (element.tabIndex < 0 || element.matches(':disabled') || element.closest('.ui5-grid-table-row-resizer-menu'))
        return false
      const style = getComputedStyle(element)
      return !element.hidden && style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse' && element.getClientRects().length > 0
    })
  const sourceIndex = candidates.indexOf(source)
  const adjacentIndex = sourceIndex < 0 ? -1 : sourceIndex + (backwards ? -1 : 1)
  const adjacent = adjacentIndex >= 0 ? candidates[adjacentIndex] : undefined
  adjacent?.focus()
}
function onInteractiveResizerMenuKeydown(event: KeyboardEvent) {
  if (!(event.target instanceof HTMLElement))
    return
  const menu = event.currentTarget as HTMLElement
  const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])'))
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeInteractiveResizerMenu(true)
    return
  }
  if (event.key === 'Tab') {
    event.preventDefault()
    event.stopPropagation()
    closeInteractiveResizerMenu()
    void nextTick(() => {
      const resizer = interactiveResizerElement.value
      if (resizer)
        focusAdjacentTabbableElement(resizer, event.shiftKey)
    })
    return
  }

  const currentItem = event.target.closest<HTMLElement>('[role="menuitem"]')
  const currentIndex = currentItem ? items.indexOf(currentItem) : -1
  let targetIndex: number | undefined
  switch (event.key) {
    case 'ArrowDown':
      targetIndex = Math.min(items.length - 1, Math.max(0, currentIndex + 1))
      break
    case 'ArrowUp':
      targetIndex = Math.max(0, currentIndex < 0 ? 0 : currentIndex - 1)
      break
    case 'Home':
    case 'PageUp':
      targetIndex = 0
      break
    case 'End':
    case 'PageDown':
      targetIndex = items.length - 1
      break
  }
  if (targetIndex === undefined || !items[targetIndex])
    return
  event.preventDefault()
  event.stopPropagation()
  items[targetIndex]!.focus()
}
function runInteractiveResizerMenuAction(action: InteractiveResizerMenuAction) {
  const count = visibleRowCount.value
  if (action === 'rowUp')
    setInteractiveRowCount(Math.max(count - 1, interactiveMinRowCount.value))
  else if (action === 'rowDown')
    setInteractiveRowCount(Math.min(count + 1, interactiveMaxRowCount.value))
  else if (action === 'minimize')
    setInteractiveRowCount(interactiveMinRowCount.value)
  else setInteractiveRowCount(interactiveMaxRowCount.value)
  closeInteractiveResizerMenu(true)
}
function onTablePointerDown(event: PointerEvent) {
  if (interactiveResizerMenuVisible.value && !(event.target as HTMLElement | null)?.closest('.ui5-grid-table-row-resizer-menu'))
    closeInteractiveResizerMenu()
}
let rowModeObserver: ResizeObserver | undefined
let horizontalScrollbarObserver: ResizeObserver | undefined
let rowModeAdjustmentFrame = 0
let autoRowModeAdjustmentInterval: ReturnType<typeof setInterval> | undefined
let lastAutoRowModeAvailableHeight = 0
function recalculateAutoRowCount() {
  if (!autoRowModeMeasured || !usesAutoRowMode())
    return

  const calculated = Math.floor(Math.max(0, lastAutoRowModeAvailableHeight - effectiveHeaderAreaHeight.value - 16) / effectiveRowHeight.value)
  const nextCount = clampAutoRowCount(calculated)
  if (nextCount !== autoVisibleRowCount.value) {
    autoVisibleRowCount.value = nextCount
  }
}
function onWindowResize() {
  refreshInteractiveMaxRowCount()
}
function updateHorizontalScrollbarReservation() {
  const root = rootElement.value
  const scrollArea = root?.querySelector<HTMLElement>('.ui5-grid-table-scroll')
  const tableContent = root?.querySelector<HTMLElement>('.sapUiTableCnt')
  const headerCells = root?.querySelectorAll<HTMLElement>('.ui5-grid-table-scroll thead tr:last-child .sapUiTableHeaderCell')
  const lastHeaderCell = headerCells?.[headerCells.length - 1]
  if (tableContent && lastHeaderCell && rowModeValue.value && getComputedStyle(root!).direction !== 'rtl') {
    const cellRect = lastHeaderCell.getBoundingClientRect()
    // The separator starts at the content's left edge, before the row selector column: in Fixed mode it runs to the
    // end of the scroll area's visible width, so it also covers that column's width.
    const width = rowModeValue.value.type === 'Fixed' && scrollArea
      ? Math.ceil(scrollArea.getBoundingClientRect().left - tableContent.getBoundingClientRect().left + scrollArea.clientWidth)
      : Math.ceil(cellRect.right - tableContent.getBoundingClientRect().left + 1)
    tableContent.style.setProperty('--ui5-vue-table-header-separator-width', `${width}px`)
  }
  else {
    tableContent?.style.removeProperty('--ui5-vue-table-header-separator-width')
  }

  if (!scrollArea)
    return
  const hasHorizontalOverflow = scrollArea.scrollWidth > scrollArea.clientWidth + 1
  if (horizontalContentOverflow.value !== hasHorizontalOverflow)
    horizontalContentOverflow.value = hasHorizontalOverflow
  // Reserve height only when the table actually overflows horizontally, as OpenUI5 does.
  const defaultScrollbarHeight = window.matchMedia?.('(pointer: coarse)').matches ? 8 : 16
  const scrollbarHeight = measureHorizontalScrollbarHeight(scrollArea, defaultScrollbarHeight)
  if (scrollbarHeight !== horizontalScrollbarHeight.value)
    horizontalScrollbarHeight.value = scrollbarHeight
}
watch([columns, rowModeValue], () => {
  if (rowModeValue.value)
    void nextTick(updateHorizontalScrollbarReservation)
}, { deep: true, flush: 'post' })
function getAutoRowModeChromeHeight(referenceElement?: HTMLElement) {
  const root = rootElement.value
  if (!root)
    return (titleValue.value ? 36 : 0) + effectiveHeaderAreaHeight.value + 16

  // Measure chrome outside the row container. root.scrollHeight includes the
  // fixed table height and changes with the row viewport, feeding Auto back
  // into its own calculation.
  const tableChromeHeight = [...root.children]
    .filter(child => !child.classList.contains('sapUiTableCnt'))
    .reduce((height, child) => height + (child as HTMLElement).offsetHeight, 0)
  const siblingChromeHeight = referenceElement && referenceElement !== root
    ? [...referenceElement.children]
        .filter(child => child !== root)
        .reduce((height, child) => height + (child as HTMLElement).offsetHeight, 0)
    : 0
  return tableChromeHeight + siblingChromeHeight
}
function updateAutoRowModeAvailableHeight(availableHeight: number) {
  autoRowModeMeasured = true
  if (Math.abs(availableHeight - lastAutoRowModeAvailableHeight) < 5)
    return
  lastAutoRowModeAvailableHeight = availableHeight
  if (rowModeAdjustmentFrame)
    cancelAnimationFrame(rowModeAdjustmentFrame)
  rowModeAdjustmentFrame = requestAnimationFrame(() => {
    rowModeAdjustmentFrame = 0
    recalculateAutoRowCount()
    refreshInteractiveMaxRowCount()
  })
}
function measureAutoRowModeAvailableHeight(target: HTMLElement) {
  const style = window.getComputedStyle(target)
  const paddingTop = Number.parseFloat(style.paddingTop) || 0
  const paddingBottom = Number.parseFloat(style.paddingBottom) || 0
  const contentHeight = target.clientHeight - paddingTop - paddingBottom
  updateAutoRowModeAvailableHeight(Math.max(0, Math.floor(contentHeight - getAutoRowModeChromeHeight(target))))
}
function usesAutoRowMode() {
  return rowModeValue.value?.type === 'Auto'
    || (!rowModeValue.value && visibleRowCountModeValue.value === 'Auto')
}
function getAutoRowModeMeasurementTarget() {
  return localProps.height ? rootElement.value : rootElement.value?.parentElement
}
function syncAutoRowModeAdjustmentInterval() {
  if (!usesAutoRowMode()) {
    if (autoRowModeAdjustmentInterval)
      clearInterval(autoRowModeAdjustmentInterval)
    autoRowModeAdjustmentInterval = undefined
    return
  }
  if (!getAutoRowModeMeasurementTarget() || autoRowModeAdjustmentInterval)
    return
  autoRowModeAdjustmentInterval = setInterval(() => {
    const target = getAutoRowModeMeasurementTarget()
    if (target)
      measureAutoRowModeAvailableHeight(target)
  }, 200)
}
function observeAutoRowModeMeasurementTarget() {
  const target = getAutoRowModeMeasurementTarget()
  rowModeObserver?.disconnect()
  if (target)
    rowModeObserver?.observe(target)
  syncAutoRowModeAdjustmentInterval()
}
let pendingContextRequestBinding: Ui5TableBindingLike<DataRow> | undefined
let pendingContextRequests = new Map<string, Promise<unknown>>()
const pendingContextRequestCounts = new WeakMap<Ui5TableBindingLike<DataRow>, number>()
let contextRequestHideTimeout: ReturnType<typeof setTimeout> | undefined
let eventObservedBinding: Ui5TableBindingLike<DataRow> | undefined
let eventObservedDataRequested: (() => void) | undefined
let eventObservedDataReceived: (() => void) | undefined

function setAutomaticBusyForCurrentBinding() {
  if (contextRequestHideTimeout) {
    clearTimeout(contextRequestHideTimeout)
    contextRequestHideTimeout = undefined
  }
  automaticBusyValue.value = Boolean(bindingValue.value && (pendingContextRequestCounts.get(bindingValue.value) ?? 0) > 0)
}

function onContextRequestStarted(binding: Ui5TableBindingLike<DataRow>) {
  pendingContextRequestCounts.set(binding, (pendingContextRequestCounts.get(binding) ?? 0) + 1)
  if (binding === bindingValue.value) {
    if (contextRequestHideTimeout) {
      clearTimeout(contextRequestHideTimeout)
      contextRequestHideTimeout = undefined
    }
    automaticBusyValue.value = true
  }
}

function onContextRequestSettled(binding: Ui5TableBindingLike<DataRow>) {
  const pendingCount = Math.max(0, (pendingContextRequestCounts.get(binding) ?? 0) - 1)
  pendingContextRequestCounts.set(binding, pendingCount)
  if (binding !== bindingValue.value || pendingCount > 0)
    return

  if (contextRequestHideTimeout)
    clearTimeout(contextRequestHideTimeout)
  contextRequestHideTimeout = setTimeout(() => {
    contextRequestHideTimeout = undefined
    if (binding === bindingValue.value && (pendingContextRequestCounts.get(binding) ?? 0) === 0)
      automaticBusyValue.value = false
  }, 10)
}

function observeBindingRequestEvents(binding: Ui5TableBindingLike<DataRow> | undefined) {
  if (eventObservedBinding) {
    if (eventObservedDataRequested)
      eventObservedBinding.detachDataRequested?.(eventObservedDataRequested)
    if (eventObservedDataReceived)
      eventObservedBinding.detachDataReceived?.(eventObservedDataReceived)
  }
  eventObservedBinding = undefined
  eventObservedDataRequested = undefined
  eventObservedDataReceived = undefined

  if (!binding?.attachDataRequested || !binding.detachDataRequested || !binding.attachDataReceived || !binding.detachDataReceived)
    return

  eventObservedBinding = binding
  eventObservedDataRequested = () => onContextRequestStarted(binding)
  eventObservedDataReceived = () => onContextRequestSettled(binding)
  binding.attachDataRequested(eventObservedDataRequested)
  binding.attachDataReceived(eventObservedDataReceived)
}

async function requestVisibleContexts() {
  if (hierarchySource.value)
    return
  const binding = bindingValue.value
  if (!binding?.requestContexts || pendingBindingQueryRequests.has(binding))
    return
  if (pendingContextRequestBinding !== binding) {
    pendingContextRequestBinding = binding
    pendingContextRequests = new Map()
  }
  const requestMap = pendingContextRequests
  const isScrollRequest = firstVisibleRowChangeWasScroll
  firstVisibleRowChangeWasScroll = false
  try {
    const { count, fixedTop, fixedBottom } = standardizedRowCounts.value
    let requestCount = rowModeHidesEmptyRows.value && count === 0 ? visibleRowCount.value : count
    if (rowModeValue.value?.type === 'Auto' && !autoRowModeMeasured && typeof window !== 'undefined') {
      // OpenUI5 requests enough rows for the initial viewport while Auto mode
      // waits for its first layout measurement, avoiding a follow-up fetch on startup.
      requestCount = Math.max(requestCount, Math.ceil(window.innerHeight / 25))
    }
    const scrolledPastFixedTop = firstVisibleRow.value > 0 && fixedTop > 0
    const totalRowCount = binding.getLength?.() ?? binding.length?.value ?? displayRows.value.length
    const finalRowCount = binding.isLengthFinal?.() ? totalRowCount : undefined
    const configuredThreshold = isScrollRequest && scrollThresholdValue.value !== -1
      ? scrollThresholdValue.value
      : thresholdValue.value
    const scrollableRowCount = Math.max(0, requestCount - fixedTop - fixedBottom)
    // Page navigation requests exactly the shown page ($skip/$top), without prefetching the next rows.
    const threshold = configuredThreshold === 0 || pageNavigation.value ? 0 : Math.max(scrollableRowCount, configuredThreshold)
    const requests: Promise<unknown>[] = []
    const requestRange = (start: number, requestedLength: number) => {
      const length = finalRowCount === undefined
        ? requestedLength
        : Math.min(requestedLength, finalRowCount - start)
      if (length <= 0)
        return
      const key = `${start}:${length}`
      let request = requestMap.get(key)
      if (!request) {
        onContextRequestStarted(binding)
        request = Promise.resolve().then(() => binding.requestContexts!(start, length))
        requestMap.set(key, request)
        void request.then(
          () => {
            if (requestMap.get(key) === request)
              requestMap.delete(key)
            onContextRequestSettled(binding)
          },
          () => {
            if (requestMap.get(key) === request)
              requestMap.delete(key)
            onContextRequestSettled(binding)
          },
        )
      }
      requests.push(request)
    }

    if (scrolledPastFixedTop)
      requestRange(0, fixedTop)

    const middleStart = firstVisibleRow.value + (scrolledPastFixedTop ? fixedTop : 0)
    const middleLength = requestCount - fixedBottom - (scrolledPastFixedTop ? fixedTop : 0) + threshold
    if (middleLength > 0) {
      const chunkSize = threshold && !fixedTop && !fixedBottom ? props.serverScrollChunkSize : undefined
      if (chunkSize) {
        const start = Math.floor(middleStart / chunkSize) * chunkSize
        const end = Math.ceil((middleStart + middleLength) / chunkSize) * chunkSize
        requestRange(start, end - start)
      }
      else {
        requestRange(middleStart, middleLength)
      }
    }

    if (fixedBottom > 0 && requestCount - fixedBottom < totalRowCount)
      requestRange(Math.max(0, totalRowCount - fixedBottom), fixedBottom)

    await Promise.all(requests)
  }
  catch {
    // The binding owns and exposes its request error state.
  }
}
let rowsUpdatedFrame = 0
function emitRowsUpdated() {
  if (rowsUpdatedFrame)
    return
  rowsUpdatedFrame = requestAnimationFrame(() => {
    rowsUpdatedFrame = 0
    emitTableEvent('rowsUpdated', {})
  })
}
watch([visibleRows, columns], emitRowsUpdated, { deep: true, flush: 'post' })
watch(bindingValue, (binding, _previousBinding, onCleanup) => {
  if (!binding?.attachChange)
    return
  const handler = (event?: unknown) => {
    rowBindingRevision.value++
    const changeEvent = event && typeof event === 'object' ? event as { getParameter?: (name: string) => unknown, reason?: unknown } : undefined
    const reason = changeEvent?.getParameter?.('reason') ?? changeEvent?.reason
    const normalizedReason = String(reason).toLowerCase()
    if (normalizedReason === 'sort' || normalizedReason === 'filter') {
      if (!hasSelectionPlugin())
        clearSelectionState()
      setFirstVisibleRow(0)
    }
  }
  binding.attachChange(handler)
  onCleanup(() => binding.detachChange?.(handler))
}, { immediate: true })
onMounted(() => {
  const table = rootElement.value?.querySelector<HTMLElement>('.sapUiTableCtrl')
  if (table?.querySelector('.sapUiTableContentRow'))
    emitRowsUpdated()
})
onMounted(() => {
  updateHorizontalScrollbarReservation()
  if (typeof ResizeObserver === 'undefined')
    return
  const scrollArea = rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-scroll')
  const layout = scrollArea?.querySelector<HTMLElement>('.ui5-grid-table-layout')
  if (!scrollArea)
    return
  horizontalScrollbarObserver = new ResizeObserver(updateHorizontalScrollbarReservation)
  horizontalScrollbarObserver.observe(scrollArea)
  if (layout)
    horizontalScrollbarObserver.observe(layout)
})
onUpdated(updateHorizontalScrollbarReservation)
onMounted(() => {
  syncGroupByColumn()
  syncClientGroupingSort()
})
onMounted(measureHeaderArea)
onMounted(() => {
  if (localProps.navigationMode === 'Paginator')
    setNavigationMode('Paginator')
})
onUpdated(measureHeaderArea)
onMounted(() => {
  void requestVisibleContexts()
})
onMounted(() => {
  syncGridTableDensity()
  if (typeof MutationObserver === 'undefined' || !rootElement.value)
    return
  densityObserver = new MutationObserver(syncGridTableDensity)
  let ancestor: Element | null = rootElement.value
  while (ancestor) {
    densityObserver.observe(ancestor, { attributes: true, attributeFilter: ['class'] })
    ancestor = ancestor.parentElement
  }
})
onMounted(() => {
  refreshInteractiveMaxRowCount()
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onWindowResize)
    window.addEventListener('pointerdown', onCellFilterMenuOutsidePointerDown)
    window.addEventListener('pointerdown', onColumnMenuOutsidePointerDown)
  }
})
onMounted(() => {
  if (typeof ResizeObserver === 'undefined')
    return
  const target = getAutoRowModeMeasurementTarget()
  if (!target)
    return
  rowModeObserver = new ResizeObserver(([entry]) => {
    const availableHeight = Math.max(0, Math.floor(entry.contentRect.height - getAutoRowModeChromeHeight(entry.target as HTMLElement)))
    updateAutoRowModeAvailableHeight(availableHeight)
  })
  rowModeObserver.observe(target)
  syncAutoRowModeAdjustmentInterval()
})
watch([firstVisibleRow, visibleRowCount, standardizedRowCounts, bindingValue], () => {
  void requestVisibleContexts()
})
watch(() => bindingValue.value?.length?.value, () => {
  void requestVisibleContexts()
})
watch([bindingValue, enableGroupingValue, groupByValue, registeredColumnList], syncClientGroupingSort, { immediate: true, flush: 'post' })
watch([items, selectionDataCount], () => {
  const nextCount = selectionDataCount.value
  if (previousSelectionDataCount != null && previousSelectionDataCount > 0 && nextCount != null && nextCount !== previousSelectionDataCount)
    clearSelectionState()
  if (nextCount != null)
    previousSelectionDataCount = nextCount
  setFirstVisibleRow(firstVisibleRow.value)
})
watch(rowContextsAvailable, (available) => {
  if (available)
    setFirstVisibleRow(firstVisibleRow.value)
})
watch(displayRows, () => {
  const previousFirstVisibleRow = firstVisibleRow.value
  setFirstVisibleRow(previousFirstVisibleRow)
  if (firstVisibleRow.value === previousFirstVisibleRow)
    closeRowContextMenus()
})
watch(visibleRowCount, () => {
  setFirstVisibleRow(firstVisibleRow.value)
  void nextTick(refreshInteractiveMaxRowCount)
})
watch([effectiveRowHeight, effectiveHeaderAreaHeight], () => {
  recalculateAutoRowCount()
  setFirstVisibleRow(firstVisibleRow.value)
  void nextTick(() => {
    refreshInteractiveMaxRowCount()
    observeAutoRowModeMeasurementTarget()
  })
})
watch(() => localProps.firstVisibleRow, (value) => {
  if (value !== firstVisibleRow.value)
    setFirstVisibleRow(value)
})
watch(() => localProps.selectedIndex, (value) => {
  selectedIndexPropertyValue.value = value
  if (hasSelectionPlugin())
    return
  if (value !== selectedLeadIndex.value)
    applySelectedIndex(value)
}, { immediate: true })
watch(() => localProps.selectionMode, (value) => {
  const normalized = normalizeSelectionMode(value)
  if (hasSelectionPlugin()) {
    console.error('If a selection plugin is applied to the table, the selection mode is controlled by the plugin.')
    return
  }
  if (selectionMode.value === normalized)
    return
  selectionMode.value = normalized
  clearSelectionState()
})
watch(() => localProps.title, (value) => {
  titleValue.value = value
})
watch(() => localProps.footer, (value) => {
  footerValue.value = value
})
watch(() => localProps.toolbar, (value) => {
  toolbarValue.value = value
})
watch(() => localProps.extension, (value) => {
  extensionValue.value = value == null ? [] : Array.isArray(value) ? [...value] : [value]
})
watch(() => localProps.noData, (value) => {
  noDataValue.value = value
})
watch(() => localProps.tooltip, (value, previous) => {
  if (value !== previous)
    warnUnsupportedTableTooltip()
  updateTooltip(value)
})
watch(() => localProps.enableGrouping, (value) => {
  if (enableGroupingValue.value !== value) {
    collapsedGroupKeys.value = new Set()
    collapsedGroupSelections.clear()
  }
  enableGroupingValue.value = value
  syncGroupByColumn()
})
watch(() => localProps.showOverlay, (value) => {
  showOverlayValue.value = value
})
watch(() => localProps.visible, (value) => {
  visibleValue.value = value
})
watch(() => localProps.blocked, (value) => {
  blockedValue.value = value
})
watch(() => localProps.fieldGroupIds, (value) => {
  fieldGroupIdsValue.value = [...value]
})
watch(() => localProps.enableBusyIndicator, (value) => {
  enableBusyIndicatorValue.value = value
  if (!value)
    disableBusyIndicator()
  else
    setAutomaticBusyForCurrentBinding()
})
watch(() => localProps.busy, (value) => {
  busyValue.value = value
})
watch(() => localProps.busyIndicatorDelay, (value) => {
  busyIndicatorDelayValue.value = Math.trunc(value)
})
watch(() => localProps.busyIndicatorSize, (value) => {
  busyIndicatorSizeValue.value = value
})
let focusBeforeBusy: HTMLElement | null = null
let restoreBusyFocus = false
watch(busyIndicatorVisible, async (visible) => {
  if (visible && focusBeforeBusy) {
    await nextTick()
    const focusTarget = blockedValue.value
      ? blockedLayerElement.value
      : rootElement.value?.querySelector<HTMLElement>('.ui5-grid-table-busy')
    focusTarget?.focus({ preventScroll: true })
  }
  else if (restoreBusyFocus && !blockedValue.value) {
    await nextTick()
    if (focusBeforeBusy?.isConnected)
      focusBeforeBusy.focus({ preventScroll: true })
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
  syncBlockedChildren()
})
watch(effectiveBusyValue, (busy) => {
  if (busyIndicatorDelayTimeout) {
    clearTimeout(busyIndicatorDelayTimeout)
    busyIndicatorDelayTimeout = undefined
  }
  if (!busy) {
    const root = rootElement.value
    const busyIndicator = root?.querySelector<HTMLElement>('.ui5-grid-table-busy')
    restoreBusyFocus = Boolean(busyIndicator && root?.ownerDocument.activeElement === busyIndicator)
    busyIndicatorVisible.value = false
    return
  }
  const root = rootElement.value
  const activeElement = root?.ownerDocument.activeElement
  focusBeforeBusy = activeElement instanceof HTMLElement && root?.querySelector('.sapUiTableCnt')?.contains(activeElement) ? activeElement : null
  if (busyIndicatorVisible.value)
    return
  const delay = busyIndicatorDelayValue.value
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorDelayTimeout = setTimeout(() => {
    busyIndicatorDelayTimeout = undefined
    if (effectiveBusyValue.value)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch(effectiveBusyValue, reportBusyStateChange)
watch(() => localProps.rowActionCount, (value) => {
  rowActionCountValue.value = value
})
watch(() => localProps.fixedColumnCount, (value) => {
  fixedColumnCountValue.value = value
})
watch(() => localProps.fixedRowCount, (value) => {
  fixedRowCountValue.value = value
  setFirstVisibleRow(firstVisibleRow.value)
})
watch(() => localProps.fixedBottomRowCount, (value) => {
  fixedBottomRowCountValue.value = value
  setFirstVisibleRow(firstVisibleRow.value)
})
watch(() => localProps.rowMode, (value) => {
  const next = value == null ? null : typeof value === 'object' ? toRaw(value) : value
  const normalized = normalizeTableRowMode(next)
  if (toRaw(rowModeAggregationValue.value) !== next) {
    setDependentParent(rowModeAggregationValue.value, null)
    setDependentParent(next, api)
  }
  rowModeAggregationValue.value = next
  rowModeValue.value = normalized
  recalculateAutoRowCount()
  interactiveRowCountOverride.value = null
  void nextTick(refreshInteractiveMaxRowCount)
})
watch([rowModeValue, visibleRowCountModeValue, () => localProps.height], observeAutoRowModeMeasurementTarget, { flush: 'post' })
watch(() => localProps.creationRow, (value) => {
  creationRowValue.value = value
})
watch(() => localProps.rowActionTemplate, (value) => {
  rowActionTemplateValue.value = value
})
watch(() => localProps.rowSettingsTemplate, (value) => {
  rowSettingsTemplateValue.value = value
})
watch(() => localProps.showScrollHandle, (value) => {
  if (value !== 'Off')
    return
  scrollHandleVisible.value = false
  clearTimeout(scrollHandleHideTimeout)
  scrollHandleHideTimeout = undefined
})
watch(() => localProps.visibleRowCountMode, (value) => {
  visibleRowCountModeValue.value = value
  recalculateAutoRowCount()
  void nextTick(refreshInteractiveMaxRowCount)
})
watch(() => localProps.minAutoRowCount, (value) => {
  minAutoRowCountValue.value = value
  recalculateAutoRowCount()
  void nextTick(refreshInteractiveMaxRowCount)
})
watch(() => localProps.threshold, (value) => {
  thresholdValue.value = value
})
watch(() => localProps.scrollThreshold, (value) => {
  scrollThresholdValue.value = value
})
watch(() => localProps.navigationMode, value => setNavigationMode(value))
watch(() => localProps.groupBy, (value) => {
  if (groupByValue.value !== value) {
    collapsedGroupKeys.value = new Set()
    collapsedGroupSelections.clear()
  }
  groupByValue.value = value
  syncGroupByColumn()
})
watch(() => localProps.contextMenu, (value) => {
  contextMenuValue.value = updateContextMenuAggregation(contextMenuValue.value, value)
})
watch(() => localProps.groupHeaderRowContextMenu, (value) => {
  groupHeaderRowContextMenuValue.value = updateContextMenuAggregation(groupHeaderRowContextMenuValue.value, value)
})
watch(() => localProps.plugins, (value) => {
  const previous = pluginValues.value
  const next = [...value]
  for (const plugin of previous) {
    if (!next.includes(plugin))
      setPluginParent(plugin, null)
  }
  for (const plugin of next) {
    if (!previous.includes(plugin))
      setPluginParent(plugin, api)
  }
  pluginValues.value = next
})
watch(() => localProps.dragDropConfig, (value) => {
  dragDropConfigValues.value = [...value]
})
watch(() => localProps.binding, (value) => {
  if (value)
    unboundAggregations.delete('rows')
  bindingValue.value = value
})
watch(() => localProps.rowsPath, () => unboundAggregations.delete('rows'))
watch(bindingValue, (binding) => {
  observeBindingRequestEvents(binding)
  setAutomaticBusyForCurrentBinding()
}, { immediate: true })
watch(() => localProps.model, value => applyModel(value as Ui5ModelInstance | undefined), { immediate: true })
const inheritedModelContext = (modelContext as typeof modelContext & { parent?: typeof modelContext }).parent
watch(
  () => [...objectBindings.keys()].map(modelName => ({ modelName, context: inheritedModelContext?.getBindingContext(modelName) })),
  (next, previous) => {
    const previousContexts = new Map(previous.map(entry => [entry.modelName, entry.context]))
    for (const { modelName, context } of next) {
      if (!previousContexts.has(modelName) || previousContexts.get(modelName) === context)
        continue
      const current = objectBindings.get(modelName)
      if (!current || current.parentContext === context)
        continue
      const { info } = current
      unbindObject(modelName)
      bindObject(info)
    }
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  isUnmounting = true
  cleanupTable()
})
let tableCleanupComplete = false
function cleanupTable() {
  if (tableCleanupComplete)
    return
  tableCleanupComplete = true
  restoreActiveClientGroupingSort()
  clearNativeEventHandlers()
  destroyTooltip()
  for (const objectBinding of objectBindings.values()) {
    objectBinding.binding?.detachChange?.(objectBinding.onChange)
    objectBinding.binding?.destroy?.()
  }
  objectBindings.clear()
  const ownedChildren = new Set([
    rowModeAggregationValue.value,
    contextMenuValue.value,
    groupHeaderRowContextMenuValue.value,
    layoutDataValue.value,
    fieldHelpDisplayValue.value,
  ])
  for (const child of ownedChildren) {
    setDependentParent(child, null)
    destroyTableAggregationChild(child)
  }
  rowModeAggregationValue.value = null
  rowModeValue.value = null
  contextMenuValue.value = null
  groupHeaderRowContextMenuValue.value = null
  layoutDataValue.value = undefined
  fieldHelpDisplayValue.value = undefined
  const rowsAggregationBinding = aggregationBindings.get('rows')
  if (rowsAggregationBinding)
    disposeTableAggregationBinding(rowsAggregationBinding)
  aggregationBindings.delete('rows')
  unbindColumns()
  observeBindingRequestEvents(undefined)
  for (const propertyBinding of cellPropertyBindings.values())
    propertyBinding.destroy()
  cellPropertyBindings.clear()
  destroyDependents()
  if (runtimePluginHost)
    deactivateRuntimePlugins(runtimePluginHost)
  destroyPlugin(false)
  void clearDataStateFilter().catch(() => {})
  if (interactiveResizerAnnouncementTimer)
    clearTimeout(interactiveResizerAnnouncementTimer)
  if (wheelScrollFrame)
    cancelAnimationFrame(wheelScrollFrame)
  if (rowsUpdatedFrame)
    cancelAnimationFrame(rowsUpdatedFrame)
  blockedChildrenObserver?.disconnect()
  rowModeObserver?.disconnect()
  if (autoRowModeAdjustmentInterval)
    clearInterval(autoRowModeAdjustmentInterval)
  horizontalScrollbarObserver?.disconnect()
  clearTimeout(scrollHandleHideTimeout)
  if (contextRequestHideTimeout)
    clearTimeout(contextRequestHideTimeout)
  if (busyIndicatorDelayTimeout)
    clearTimeout(busyIndicatorDelayTimeout)
  clearTimeout(touchScrollEndTimeout)
  scrollHandleDragCleanup?.()
  if (rowModeAdjustmentFrame)
    cancelAnimationFrame(rowModeAdjustmentFrame)
  densityObserver?.disconnect()
  if (typeof window !== 'undefined')
    window.removeEventListener('resize', onWindowResize)
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointerdown', onCellFilterMenuOutsidePointerDown)
    window.removeEventListener('pointerdown', onColumnMenuOutsidePointerDown)
  }
}
function destroy(_suppressInvalidate = false) {
  if (destroyedValue.value || isUnmounting)
    return
  destroyedValue.value = true
  cleanupTable()
}

const tablePropertyApi = Object.fromEntries(tablePropertyNames.flatMap((name) => {
  const suffix = name[0].toUpperCase() + name.slice(1)
  return [
    [`get${suffix}`, () => getProperty(name)],
    [`set${suffix}`, (value: unknown) => setProperty(name, value)],
  ]
}))
const tableSpecificEventApi = Object.fromEntries(tableEventNames.flatMap((eventName) => {
  const suffix = `${eventName[0]!.toUpperCase()}${eventName.slice(1)}`
  return [
    [`attach${suffix}`, (...args: unknown[]) => attachTableEvent(eventName, args)],
    [`detach${suffix}`, (handler: TableEventRegistration['handler'], listener?: unknown) => detachTableEvent(eventName, handler, listener)],
    [`fire${suffix}`, (parameters: Record<string, unknown> = {}) => {
      fireTableEvent(eventName, parameters)
      return api
    }],
  ]
}))
const inheritedEventNames = ['formatError', 'modelContextChange', 'parseError', 'validateFieldGroup', 'validationError', 'validationSuccess'] as const
const inheritedEventApi = Object.fromEntries(inheritedEventNames.flatMap((eventName) => {
  const suffix = `${eventName[0]!.toUpperCase()}${eventName.slice(1)}`
  return [
    [`attach${suffix}`, (...args: unknown[]) => attachTableEvent(eventName, args)],
    [`detach${suffix}`, (handler: TableEventRegistration['handler'], listener?: unknown) => detachTableEvent(eventName, handler, listener)],
    [`fire${suffix}`, (parameters: Record<string, unknown> = {}) => {
      fireTableEvent(eventName, parameters)
      return api
    }],
  ]
}))
const api = {
  ...styleClassApi,
  ...tablePropertyApi,
  ...tableSpecificEventApi,
  ...inheritedEventApi,
  applySettings,
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  allowTextSelection,
  findAggregatedObjects,
  findElements,
  attachEvent: (...args: unknown[]) => attachTableEvent(String(args[0] ?? ''), args.slice(1)),
  attachEventOnce: (...args: unknown[]) => attachTableEvent(String(args[0] ?? ''), args.slice(1), true),
  detachEvent: (eventId: string, handler: TableEventRegistration['handler'], listener?: unknown) => detachTableEvent(eventId, handler, listener),
  fireEvent(eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling = false) {
    if (typeof parameters === 'boolean') {
      enableEventBubbling = allowPreventDefault === true
      allowPreventDefault = parameters
      parameters = undefined
    }
    return fireTableEvent(eventId, parameters ?? {}, allowPreventDefault, enableEventBubbling)
  },
  addSelectionInterval,
  applyFocusInfo,
  autoResizeColumn,
  clearSelection,
  exportData,
  filter,
  focus,
  bindObject,
  unbindObject,
  bindProperty,
  unbindProperty,
  bindContext,
  unbindContext,
  bindElement,
  unbindElement,
  getObjectBinding,
  getElementBinding,
  getBinding,
  getBindingInfo,
  isBound,
  getBindingPath,
  getBindingContext,
  getBindingContextPath,
  getContextByIndex,
  getDependents,
  getCustomData,
  addCustomData,
  insertCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  indexOfCustomData,
  data,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getFocusInfo,
  getSelectedIndex,
  getSelectedIndices,
  getSortedColumns,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  getControlsByFieldGroupId,
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  getOwnModels: () => modelContext.getOwnModels(),
  getModel,
  hasModel,
  isIndexSelected,
  removeSelectionInterval,
  selectAll,
  setEnableGrouping,
  setFirstVisibleRow,
  setFooter,
  setGroupBy,
  setBindingContext,
  setModel,
  setNavigationMode,
  setScrollThreshold,
  setSelectedIndex,
  setSelectionInterval,
  setSelectionMode,
  setThreshold,
  setTitle,
  setTooltip,
  sort,
  getColumns,
  getRows,
  getRowCount,
  getColumn,
  indexOfColumn,
  getRow,
  indexOfRow,
  getDataRow,
  getDataRows,
  indexOfDataRow,
  getCellControl,
  destroyRowMode,
  getFirstVisibleRow,
  getSelectionMode,
  setColumnVisible,
  moveColumn,
  setFixedColumnCount,
  setEnableColumnGrouping,
  setColumnWidth,
  freezeColumn,
  customFilter,
  setVisibleRowCount,
  setVisibleRowCountMode,
  setMinAutoRowCount,
  setFixedRowCount,
  setFixedBottomRowCount,
  setNoData,
  setFieldGroupIds,
  setShowOverlay,
  setEnableBusyIndicator,
  setRowActionCount,
  setRowMode,
  setBusy,
  addRow,
  insertRow,
  removeRow,
  removeAllRows,
  destroyRows,
  addColumn,
  insertColumn,
  removeColumn,
  removeAllColumns,
  destroyColumns,
  bindRows,
  unbindRows,
  bindAggregation,
  unbindAggregation,
  bindColumns,
  unbindColumns,
  getDragDropConfig,
  indexOfDragDropConfig,
  setContextMenu,
  getPlugin,
  getAriaLabelledBy,
  getProperty,
  prop,
  setProperty,
  getAggregation,
  setAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  destroyAggregation,
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  setCreationRow,
  getCreationRow,
  setRowActionTemplate,
  setRowSettingsTemplate,
  getBusy,
  isBusy: getBusy,
  isFocusable,
  getInterface,
  getTooltip,
  getTooltip_AsString,
  getTooltip_Text,
  getContextMenu,
  getTitle,
  getFooter,
  getNoData,
  getVisibleRowCount,
  getRowMode,
  getGroupBy,
  getRowActionTemplate,
  getRowSettingsTemplate,
  setToolbar,
  getToolbar,
  destroyToolbar,
  setExtension,
  getExtension,
  addExtension,
  insertExtension,
  removeExtension,
  removeAllExtension,
  indexOfExtension,
  destroyExtension,
  destroyTitle,
  destroyTooltip,
  destroyFooter,
  destroyNoData,
  destroyContextMenu,
  setGroupHeaderRowContextMenu,
  getGroupHeaderRowContextMenu,
  destroyGroupHeaderRowContextMenu,
  destroyCreationRow,
  destroyRowActionTemplate,
  destroyRowSettingsTemplate,
  addPlugin,
  insertPlugin,
  removePlugin,
  removeAllPlugin,
  removeAllPlugins: removeAllPlugin,
  destroyPlugin,
  destroyPlugins: destroyPlugin,
  indexOfPlugin: (plugin: Ui5TablePluginAdapter) => getPlugins().indexOf(plugin),
  getPlugins,
  setDependents,
  addDependent,
  insertDependent: (value: unknown, index: number) => addDependent(value, index),
  removeDependent,
  removeAllDependents,
  indexOfDependent: (value: unknown) => dependentValues.value.indexOf(value),
  destroyDependents,
  addDragDropConfig,
  insertDragDropConfig,
  removeDragDropConfig,
  removeAllDragDropConfig,
  destroyDragDropConfig,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getId,
  isDestroyed: () => destroyedValue.value || isUnmounting,
  clone,
  destroy,
  getIdForLabel,
  getOriginInfo,
  getParent,
  getMetadata: () => ui5GridTableMetadata,
  toString: () => `Element sap.ui.table.Table#${getId()}`,
  isA,
  bubbleEvent: bubbleTableEvent,
  getDomRef,
  placeAt,
  getFocusDomRef,
}
runtimePluginHost = {
  toString: () => `Element sap.ui.table.Table#${getId()}`,
  isA,
  getSelectionMode,
  setSelectionModeFromPlugin,
  getBinding: () => getBinding('rows') ?? undefined,
  getColumns: () => getColumns(),
  getRows: () => getRows(),
  getRowCountConstraints: () => ({ ...rowCountConstraintsValue.value }),
  setRowCountConstraints: (constraints) => { rowCountConstraintsValue.value = { ...constraints } },
  setHierarchySource(source, previous) {
    if (source && hierarchySource.value && hierarchySource.value !== source)
      throw new Error('A grid table can display one recursive hierarchy at a time.')
    if (!previous || hierarchySource.value === previous)
      hierarchySource.value = source
  },
  setODataAggregationView(owner, view) {
    if (view && aggregationView.value && aggregationView.value.owner !== owner)
      throw new Error('A grid table can display one OData aggregation view at a time.')
    if (view || aggregationView.value?.owner === owner)
      aggregationView.value = view ? { owner, view } : undefined
  },
}
exposedApiRef.current = api
tableApiParent.value = api
setTooltipParent(tooltipValue.value, api)
setDependentParent(rowModeAggregationValue.value, api)
contextMenuValue.value = updateContextMenuAggregation(undefined, contextMenuValue.value)
groupHeaderRowContextMenuValue.value = updateContextMenuAggregation(undefined, groupHeaderRowContextMenuValue.value)
for (const plugin of pluginValues.value)
  setPluginParent(plugin, api)
watch(() => getPluginAdapters().map(plugin => [plugin, runtimePluginEnabled(plugin)]), () => {
  if (runtimePluginHost && !isUnmounting)
    syncRuntimePlugins(runtimePluginHost)
}, { immediate: true, flush: 'sync' })
const clipboardRowIdentity = createUi5ClipboardRowIdentity()
const clipboard = useUi5TableClipboard({
  plugins: () => showOverlayValue.value || blockedValue.value || busyInteractionBlocked.value ? {} : props.clipboardPlugins ?? {},
  rowCount: () => displayRows.value.length,
  columnCount: () => columnLayouts.value.length,
  identity: () => JSON.stringify([
    displayRows.value.map(entry => clipboardRowIdentity(entry.row, entry.groupKey ?? entry.row[props.rowKey] ?? (externalBindingOwnsRows.value ? entry.sourceIndex : undefined))),
    columnLayouts.value.map(layout => layout.column.property),
  ]),
  cellAt: ({ row, column }) => {
    const entry = displayRows.value[row]
    const definition = columnLayouts.value[column]?.column
    if (!entry || entry.empty || entry.groupHeader || entry.summary || !definition)
      return
    const columnKey = definition.property
    return { row, column, rowData: entry.row, columnKey, value: valueFor(entry.row, columnKey), context: contextForIndex(row) }
  },
  requestRows: (start, length) => {
    if (!externalBindingOwnsRows.value)
      return
    const first = displayRows.value[start]?.sourceIndex
    if (first !== undefined)
      void Promise.resolve(bindingValue.value?.requestContexts?.(first, length)).catch(() => {})
  },
  focus: ({ row, column }) => {
    const index = columnLayouts.value[column]?.orderedIndex
    if (index !== undefined)
      void focusDataCell(row, index)
  },
})
function onTableClipboardPaste(event: ClipboardEvent) {
  clipboard.paste(event)
  onPaste(event)
}
function onTableClipboardPointerDown(event: PointerEvent) {
  clipboard.pointerDown(event)
  onTablePointerDown(event)
}
function onTableClipboardKeydown(event: KeyboardEvent) {
  onBlockedInteraction(event)
  clipboard.keydown(event)
}
withUi5ManagedObjectFallbacks(api, ui5GridTableMetadata, { instance: getCurrentInstance() })
defineExpose<Ui5GridTablePublicApi>(api)
</script>

<template>
  <div
    v-if="!destroyedValue"
    v-show="visibleValue"
    v-bind="$attrs"
    :id="tableDomId"
    ref="rootElement"
    :data-ui5-field-group-ids="fieldGroupIdsValue.length ? fieldGroupIdsValue.join(',') : undefined"
    :class="rootClasses"
    :style="rootStyle"
    :role="isTreeGrid ? 'treegrid' : 'grid'"
    tabindex="-1"
    :aria-labelledby="rootAriaLabelledBy"
    :aria-describedby="rootAriaDescribedBy($attrs['aria-describedby'])"
    :aria-rowcount="ariaRowCount"
    :aria-colcount="columns.length + (rowHeaderVisible ? 1 : 0) + (hasRowActions ? 1 : 0)"
    :aria-multiselectable="selectionMode === 'MultiToggle' ? 'true' : undefined"
    :aria-busy="effectiveBusyValue ? 'true' : undefined"
    @focusfail="onFocusFail"
    @focusin="onTableFocusin"
    @focusout="onTableFocusout"
    @click.capture="onBlockedInteraction"
    @contextmenu.capture="onBlockedInteraction"
    @pointerdown.capture="onBlockedInteraction"
    @touchstart.capture="onBlockedInteraction"
    @keyup.capture="onBlockedInteraction"
    @keypress.capture="onBlockedInteraction"
    @paste.capture="onBlockedInteraction"
    @copy="clipboard.copy"
    @paste="onTableClipboardPaste"
    @pointermove="clipboard.pointerMove"
    @pointerup="clipboard.pointerEnd"
    @pointercancel="clipboard.pointerEnd"
    @pointerleave="clipboard.pointerEnd"
    @selectstart.capture="onSelectStart"
    @pointerdown="onTableClipboardPointerDown"
    @touchstart="onTableTouchStart"
    @touchend="onTableTouchEnd"
    @keydown.capture="onTableClipboardKeydown"
    @keydown="onTableKeydown"
    @keypress="onTableKeypress"
    @keyup="onTableKeyup"
  >
    <span
      v-if="selectionMode !== 'None'"
      :id="ariaSelectionDescriptionId"
      class="sapUiInvisibleText"
      aria-hidden="true"
    >{{ ariaSelectionDescription }}</span>
    <span v-if="rowNavigationIndicators" :id="rowNavigatedTextId" class="sapUiInvisibleText" aria-hidden="true">{{ gridTableMessages.TBL_ROW_STATE_NAVIGATED }}</span>
    <span :id="ariaInvalidDescriptionId" class="sapUiInvisibleText" aria-hidden="true">{{ gridTableMessages.TBL_TABLE_INVALID }}</span>
    <span v-if="computedFixedColumnCount > 0" :id="ariaFixedColumnId" class="sapUiInvisibleText" aria-hidden="true">{{ gridTableMessages.TBL_FIXED_COLUMN }}</span>
    <span v-if="hasRequiredColumnHeader" :id="ariaRequiredColumnId" class="sapUiInvisibleText" aria-hidden="true">{{ gridTableMessages.TBL_COL_REQUIRED }}</span>
    <div class="sapUiTableOuterBefore" role="none" tabindex="0" />
    <div class="sapUiTableHiddenSizeDetector" aria-hidden="true">
      <slot />
    </div>
    <div class="sapUiTableBefore" data-sap-ui-table-acc-covered="overlay" :aria-hidden="showOverlayValue ? 'true' : undefined">
      <div
        v-if="dataStateMessage"
        :id="dataStateMessageId"
        class="sapMMsgStrip sapUiTinyMargin"
        :class="`sapMMsgStrip${dataStateMessage.type}`"
        :data-sap-ui-ms-closable="dataStateIndicator?.isFiltering() ? 'false' : 'true'"
        role="note"
      >
        <span :id="`${dataStateMessageId}-info`" class="sapUiPseudoInvisibleText">{{ messageStripTypeText(dataStateMessage.type) }} {{ gridTableMessages.MESSAGE_STRIP_CLOSABLE }}</span>
        <div class="sapMMsgStripIcon">
          <span
            class="sapUiIcon sapMIcon"
            :data-sap-ui-icon-content="sapIconRegistry[messageStripIcon(dataStateMessage.type)]?.content"
            aria-hidden="true"
            style="font-family: 'SAP-icons'"
          />
        </div>
        <div :id="`${dataStateMessageId}-content`" class="sapMMsgStripMessage">
          <span class="sapMText">{{ dataStateMessage.text }}</span>
          <a v-if="dataStateFilteringAvailable" href="#" class="sapMLnk" @click.prevent="toggleDataStateFilter">{{ dataStateFilterLinkText }}</a>
        </div>
        <button
          v-if="!dataStateIndicator?.isFiltering()"
          type="button"
          class="sapMBtnBase sapMBtn sapMMsgStripCloseButton sapUiSizeCompact"
          :aria-label="messageStripCloseText(dataStateMessage.type)"
          @click="dataStateIndicator?.close()"
        >
          <span class="sapMBtnInner sapMBtnIconFirst sapMBtnTransparent">
            <span class="sapMBtnIcon sapUiIcon sapMIcon" :data-sap-ui-icon-content="sapIconRegistry.decline.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
          </span>
        </button>
      </div>
      <div v-if="titleValue || $slots.title" :id="overlayTitleId" class="sapUiTableHdr">
        <slot v-if="$slots.title" name="title" />
        <span v-else-if="typeof titleValue === 'string'" class="sapMText sapUiTableHdrTitle">{{ titleValue }}</span>
        <SlotContent v-else-if="titleValue != null" :render="() => titleValue" />
      </div>
      <div v-if="$slots.toolbar || toolbarValue != null" class="sapUiTableTbr sapUiTableMTbr">
        <div class="sapMTB sapMTBStandard sapMTBHeader-CTX sapMTBNewFlex">
          <slot name="toolbar">
            <SlotContent v-if="toolbarValue != null" :render="() => toolbarValue" />
          </slot>
        </div>
      </div>
      <div v-if="$slots.extension || extensionValue.length > 0" class="sapUiTableExt">
        <slot name="extension">
          <SlotContent v-if="extensionValue.length > 0" :render="() => extensionValue" />
        </slot>
      </div>
      <div v-if="dataStateIndicator?.isFiltering()" class="sapUiTableExt">
        <div :id="`${dataStateMessageId}-filter-toolbar`" class="sapMIBar sapMIBar-CTX sapMTB sapMTBInactive sapMTBNewFlex sapMTBStandard sapMTB-Info-CTX" role="toolbar" :aria-labelledby="dataStateFilterInfoId">
          <span :id="dataStateFilterInfoId" class="sapMText sapUiSelectable sapMTextMaxWidth sapMBarChild sapMBarChildFirstChild sapMTBShrinkItem">{{ dataStateFilterInfoText }}</span>
        </div>
      </div>
    </div>

    <div class="sapUiTableCnt" data-sap-ui-fastnavgroup="true" data-sap-ui-pasteregion="true">
      <div
        v-if="resizingColumn?.moved"
        ref="resizeIndicatorElement"
        class="sapUiTableColRsz sapUiTableColRszActive"
        aria-hidden="true"
      />
      <div class="sapUiTableCtrlBefore sapUiSkipFocusFail" role="none" :tabindex="displayRows.length || localProps.columnHeaderVisible ? '0' : '-1'" />
      <div class="ui5-grid-table-main">
        <div v-if="rowHeaderVisible" class="ui5-grid-table-row-header sapUiTableRowHdrScr">
          <div :id="selectionMode === 'None' ? `${tableDomId}-rowselecthdr` : undefined" class="ui5-grid-table-row-header-cell sapUiTableRowSelectionHeaderCell sapUiTableHeaderSelector sapUiTableCell sapUiTableHeaderCell" role="columnheader" aria-colindex="1" :aria-label="selectionMode === 'None' ? gridTableMessages.TBL_ROW_SELECTION_COLUMN_LABEL : gridTableMessages.TBL_TABLE_SELECTION_COLUMNHEADER" tabindex="-1">
            <button
              v-if="selectionMode === 'MultiToggle' && showHeaderSelector && (!headerlessSelection || showSelectionHeaderOnly)"
              class="ui5-grid-table-select-all sapUiTableCheckBox"
              :class="{ sapUiTableCheckBoxSelected: allRowsSelected }"
              type="button"
              role="checkbox"
              :tabindex="tableItemTabIndex(tableItemKey('selectAll'))"
              :aria-label="allRowsSelected ? gridTableMessages.TBL_DESELECT_ALL : gridTableMessages.TBL_SELECT_ALL"
              :aria-checked="allRowsSelected"
              :disabled="selectionHeaderDisabled"
              :aria-disabled="selectionHeaderDisabled"
              @click="toggleAllRows"
            />
          </div>
          <div
            v-for="entry in visibleRows"
            :key="`selector-slot-${entry.slotIndex}`"
            class="sapUiTableRow sapUiTableContentRow"
            :data-ui5-row-index="entry.empty ? undefined : entry.index"
            :data-ui5-group-row-index="entry.groupHeader ? entry.index : undefined"
            :class="[rowPositionClasses(entry), { sapUiTableGroupHeaderRow: entry.groupHeader, sapUiTableSummaryRow: entry.summary, sapUiTableRowSel: selectedIndexSet.has(entry.index), sapUiTableRowSelectable: selectionMode !== 'None' && !entry.empty && !entry.groupHeader && !entry.summary, sapUiTableRowHidden: entry.empty }]"
            :role="entry.empty ? 'presentation' : 'row'"
            :aria-hidden="entry.empty ? 'true' : undefined"
            :aria-rowindex="entry.empty ? undefined : entry.index + accessibleHeaderRowCount + 1"
            :aria-level="entry.rowLevel"
            :aria-selected="entry.empty || entry.groupHeader || entry.summary ? undefined : selectedIndexSet.has(entry.index)"
          >
            <div v-if="entry.empty" class="sapUiTableCell sapUiTableRowSelectionCell" aria-hidden="true" />
            <div
              v-else-if="entry.groupHeader"
              class="sapUiTableCell sapUiTableRowSelectionCell"
              :data-ui5-row-index="entry.index"
              :data-ui5-group-row-index="entry.index"
              role="rowheader"
              aria-colindex="1"
              :aria-label="entry.groupCount === undefined ? entry.groupName : `${entry.groupName} - ${entry.groupCount}`"
              :aria-expanded="entry.groupExpanded"
              :aria-level="entry.rowLevel"
              :tabindex="selectionMode === 'None' && !groupMode ? -1 : tableItemTabIndex(tableItemKey('row', entry.index))"
              @click.stop="toggleGroup(entry.index)"
              @contextmenu="onRowContextMenu($event, entry)"
            >
              <span class="sapUiTableGroupIcon" :class="entry.groupExpanded ? 'sapUiTableGroupIconOpen' : 'sapUiTableGroupIconClosed'" aria-hidden="true">
                <span class="sapUiTableGroupHeaderText">{{ entry.groupCount === undefined ? entry.groupName : `${entry.groupName} - ${entry.groupCount}` }}</span>
              </span>
            </div>
            <div v-else-if="entry.summary" class="sapUiTableCell sapUiTableRowSelectionCell" aria-hidden="true" />
            <div
              v-else
              class="sapUiTableCell sapUiTableRowSelectionCell"
              :data-ui5-row-index="entry.index"
              role="gridcell"
              aria-colindex="1"
              :aria-labelledby="selectionMode === 'None' ? `${tableDomId}-rowselecthdr` : undefined"
              :aria-label="selectionMode === 'None' ? undefined : gridTableMessages.TBL_ROW_HEADER_LABEL"
              :aria-describedby="rowSettingsDescriptionIds(entry)"
              :tabindex="selectionMode === 'None' && !groupingColumn ? -1 : tableItemTabIndex(tableItemKey('row', entry.index))"
              @click.stop="selectFromRowSelector(entry.index, $event.shiftKey)"
              @keydown="onRowSelectorKeydown"
              @keyup="onRowSelectorKeyup($event, entry.index)"
              @contextmenu="onRowContextMenu($event, entry)"
            >
              <div
                v-if="rowHighlights"
                class="sapUiTableRowHighlight"
                :class="`sapUiTableRowHighlight${rowSettingsHighlight(entry)}`"
                aria-hidden="true"
              >
                <span :id="rowHighlightTextId(entry)" class="sapUiInvisibleText" aria-hidden="true">{{ rowSettingsHighlightText(entry) }}</span>
              </div>
            </div>
          </div>
        </div>
        <div ref="horizontalScrollArea" class="ui5-grid-table-scroll sapUiTableHSb" data-sap-ui-table-acc-covered="overlay" :aria-hidden="showOverlayValue ? 'true' : undefined" tabindex="-1" @wheel="onGridWheel" @scroll="onHorizontalScroll">
          <div v-if="showSelectionHeaderOnly" class="ui5-grid-table-selection-header-label" aria-hidden="true">
            {{ gridTableMessages.TBL_SELECT_ALL }}
          </div>
          <div class="ui5-grid-table-layout">
            <table class="sapUiTableCtrl" role="presentation" :style="tableMinWidthStyle">
              <colgroup>
                <col v-for="(column, columnIndex) in columns" :key="`column-${columnIndex}`" :style="columnStyle(column, columnIndex)">
                <template v-if="hasRowActions">
                  <col v-for="index in rowActionCount" :key="`row-action-${index}`" :style="{ width: `${index === 1 ? 1 : 2}rem` }">
                </template>
              </colgroup>
              <thead v-if="localProps.columnHeaderVisible">
                <tr v-for="headerRow in headerRows" :key="`header-row-${headerRow.index}`" class="sapUiTableColHdrTr sapUiTableHeaderRow" role="row" :aria-rowindex="headerRow.index + 1">
                  <th
                    v-for="cell in headerRow.cells"
                    :key="`header-column-${headerRow.index}-${cell.columnIndex}`"
                    class="sapUiTableCell sapUiTableHeaderCell sapUiTableHeaderDataCell"
                    :data-ui5-column-index="indexOfColumn(cell.column)"
                    :data-ui5-header-row-index="headerRow.index"
                    :class="[`sapUiTableHeaderCell${cell.column.hAlign || 'Begin'}`, {
                      sapUiTableCellLast: cell.columnIndex === columns.length - 1,
                      sapUiTableFirstVisibleColumnTH: cell.columnIndex === 0,
                      sapUiTableHeaderCellActive: cell.span === 1 && headerActionRow(cell.column) === headerRow.index && !!cell.column.headerMenu,
                      sapUiTableColSorted: cell.span === 1 && headerActionRow(cell.column) === headerRow.index && headerSortOrder(cell.column) !== 'None',
                      sapUiTableColSortedD: cell.span === 1 && headerActionRow(cell.column) === headerRow.index && headerSortOrder(cell.column) === 'Descending',
                      sapUiTableColFiltered: cell.span === 1 && headerActionRow(cell.column) === headerRow.index && cell.column.filtered,
                    }]"
                    :style="[
                      columnStyle(cell.column, cell.columnIndex, true),
                      localProps.columnHeaderHeight && localProps.columnHeaderHeight > 0 ? { height: `${localProps.columnHeaderHeight}px` } : undefined,
                    ]"
                    :colspan="cell.span > 1 ? cell.span : undefined"
                    :title="columnTooltipAsString(cell.column)"
                    role="columnheader"
                    scope="col"
                    :data-ui5-clipboard-row="clipboardPlugins && cell.span === 1 ? -1 : undefined"
                    :data-ui5-clipboard-column="clipboardPlugins && cell.span === 1 ? cell.columnIndex : undefined"
                    :aria-colindex="cell.columnIndex + (rowHeaderVisible ? 2 : 1)"
                    :aria-labelledby="headerLabelledBy(cell.column, cell.columnIndex, headerRow.index)"
                    :tabindex="tableItemTabIndex(tableItemKey('header', headerRow.index, cell.columnIndex))"
                    :aria-sort="cell.span === 1 && headerActionRow(cell.column) === headerRow.index
                      ? ariaSortOrder[headerSortOrder(cell.column)]
                      : undefined"
                    :aria-haspopup="cell.span === 1 && headerActionRow(cell.column) === headerRow.index ? headerAriaHasPopupType(cell.column) : undefined"
                    :draggable="enableColumnReordering && cell.span === 1"
                    @click="onHeaderClick(cell.column, $event)"
                    @keydown="onHeaderKeydown(cell.column, $event)"
                    @contextmenu="onColumnHeaderContextMenu($event, cell.column)"
                    @dragstart="onColumnDragStart($event, cell.column)"
                    @dragover.prevent
                    @drop.prevent="onColumnDrop($event, cell.column)"
                  >
                    <div
                      :id="headerLabelId(cell.columnIndex, headerRow.index)" class="sapUiTableCellInner" :class="{ sapUiTableFirstColumnCell: cell.columnIndex === 0 && !rowHeaderVisible }" :style="{
                        ...(cell.column.hAlign ? { justifyContent: ({ Begin: 'flex-start', Left: 'flex-start', Center: 'center', End: 'flex-end', Right: 'flex-end' } as Record<string, string>)[cell.column.hAlign] } : {}),
                        ...(cell.columnIndex === 0 && !rowHeaderVisible ? { paddingLeft: '1rem' } : {}),
                      }"
                    >
                      <SlotContent v-if="headerRow.index === 0 && cell.column._action && !cell.column.multiLabels?.length" :render="() => renderHeaderAction(cell.column._action)" />
                      <SlotContent v-if="headerRow.index === 0 && !cell.column.multiLabels?.length && cell.column.header" :render="cell.column.header" />
                      <slot v-else-if="headerRow.index === 0 && !cell.column.multiLabels?.length" name="columnHeader" :column="cell.column" :label="ui5TableLabelText(cell.column.label)">
                        <SlotContent :render="() => renderHeaderLabel(cell.column, headerRow.index)" />
                      </slot>
                      <SlotContent v-else :render="() => renderHeaderLabel(cell.column, headerRow.index)" />
                    </div>
                    <span
                      v-if="cell.span === 1 && headerActionRow(cell.column) === headerRow.index && cell.column.resizable !== false"
                      class="ui5-grid-table-column-resizer"
                      role="separator"
                      aria-orientation="vertical"
                      :aria-label="formatUi5Message(gridTableMessages.GRID_RESIZE_COLUMN, ui5TableLabelText(cell.column.label))"
                      @pointerdown.stop.prevent="onResizePointerDown($event, cell.column)"
                      @pointermove="onResizePointerMove"
                      @pointerup="onResizePointerUp"
                      @pointercancel="onResizePointerCancel"
                      @dblclick="onColumnResizeDoubleClick($event, cell.column)"
                    />
                  </th>
                  <th v-if="hasRowActions && headerRow.index === headerRowCount - 1" :id="`${tableDomId}-rowacthdr`" class="sapUiTableCell sapUiTableHeaderCell sapUiTableRowActionHeaderCell" tabindex="-1" role="columnheader" :aria-colindex="columns.length + (rowHeaderVisible ? 2 : 1)" :aria-label="gridTableMessages.TBL_ROW_ACTION_COLUMN_LABEL" />
                  <th v-if="renderDummyColumn" class="sapUiTableCellDummy" role="presentation" aria-hidden="true" />
                </tr>
                <tr v-if="extraHeaderRowCount" class="sapUiTableColHdrTr ui5-grid-table-header-extra-row" role="row" :aria-rowindex="headerRowCount + 1">
                  <th
                    v-for="(column, columnIndex) in columns"
                    :key="`header-extra-${columnIndex}`"
                    class="sapUiTableCell sapUiTableHeaderCell ui5-grid-table-header-extra-cell"
                    :class="{ sapUiTableCellLast: columnIndex === columns.length - 1, sapUiTableFirstVisibleColumnTH: columnIndex === 0 }"
                    :style="columnStyle(column, columnIndex, true)"
                    :data-ui5-column-index="indexOfColumn(column)"
                    role="gridcell"
                    :aria-colindex="columnIndex + (rowHeaderVisible ? 2 : 1)"
                  >
                    <div class="sapUiTableCellInner ui5-grid-table-header-extra-inner">
                      <slot name="headerRow" :column="column" :column-index="columnIndex" />
                    </div>
                  </th>
                  <th v-if="hasRowActions" class="sapUiTableCell sapUiTableHeaderCell sapUiTableRowActionHeaderCell" role="presentation" aria-hidden="true" />
                  <th v-if="renderDummyColumn" class="sapUiTableCellDummy" role="presentation" aria-hidden="true" />
                </tr>
              </thead>
              <tbody>
                <tr v-if="$slots.creationRow || creationRowValue || hasColumnCreationTemplate" class="sapUiTableTr sapUiTableCreationRow">
                  <template v-if="$slots.creationRow || creationRowValue">
                    <td :colspan="Math.max(columns.length + (hasRowActions ? 1 : 0), 1)" class="sapUiTableCell sapUiTableContentCell">
                      <slot name="creationRow">
                        <SlotContent v-if="creationRowValue" :render="() => creationRowValue" />
                      </slot>
                    </td>
                  </template>
                  <template v-else>
                    <td
                      v-for="(column, columnIndex) in columns"
                      :key="`creation-column-${columnIndex}`"
                      class="sapUiTableCell sapUiTableContentCell sapUiTableDataCell"
                      :class="`sapUiTableCell${column.hAlign || 'Begin'}`"
                      :style="columnStyle(column, columnIndex)"
                    >
                      <div class="sapUiTableCellInner">
                        <SlotContent v-if="column.creationCell" :render="() => creationCellContent(column)" />
                      </div>
                    </td>
                    <td v-if="hasRowActions" class="sapUiTableCell sapUiTableRowActionCell" />
                  </template>
                  <td v-if="renderDummyColumn" class="sapUiTableCellDummy" role="presentation" aria-hidden="true" />
                </tr>
                <tr
                  v-for="entry in visibleRows"
                  :id="getRowAdapterId(entry.slotIndex)"
                  :key="`row-slot-${entry.slotIndex}`"
                  class="sapUiTableTr sapUiTableContentRow"
                  :style="{ height: `${effectiveRowHeight}px`, minHeight: `${effectiveRowHeight}px`, maxHeight: `${effectiveRowHeight}px` }"
                  :data-ui5-row-index="entry.empty ? undefined : entry.index"
                  :data-ui5-group-row-index="entry.groupHeader ? entry.index : undefined"
                  :class="[rowPositionClasses(entry), {
                    sapUiTableGroupHeaderRow: entry.groupHeader,
                    sapUiTableSummaryRow: entry.summary,
                    sapUiTableRowSel: selectedIndexSet.has(entry.index),
                    sapUiTableRowSelectable: selectionMode !== 'None' && !entry.groupHeader && !entry.summary,
                    sapUiTableRowHidden: entry.empty,
                  }, rowSettingsClass(entry)]"
                  :role="entry.empty ? 'presentation' : 'row'"
                  :aria-hidden="entry.empty ? 'true' : undefined"
                  :aria-rowindex="entry.empty ? undefined : entry.index + accessibleHeaderRowCount + 1"
                  :aria-level="entry.rowLevel"
                  :aria-expanded="entry.tree?.expanded"
                  :aria-selected="entry.empty || entry.groupHeader || entry.summary ? undefined : selectedIndexSet.has(entry.index)"
                  :aria-current="!entry.empty && !entry.groupHeader && !entry.summary && rowSettingsNavigated(entry) ? 'true' : undefined"
                  :data-drop-position="activeRowsDrop?.index === entry.index ? activeRowsDrop.position : undefined"
                  :draggable="hasEnabledRowsDragSource()"
                  :data-sap-ui-draggable="hasEnabledRowsDragSource() ? 'true' : undefined"
                  @dragstart="onRowsDragStart($event, entry)"
                  @dragenter="onRowsDragEnter($event, entry)"
                  @dragover="onRowsDragOver($event, entry)"
                  @drop="onRowsDrop($event, entry)"
                  @dragend="onRowsDragEnd"
                >
                  <td
                    v-for="(layout, columnIndex) in columnLayouts"
                    :key="`body-column-${columnIndex}`"
                    class="sapUiTableCell sapUiTableContentCell sapUiTableDataCell"
                    :data-ui5-column-index="entry.empty ? undefined : layout.orderedIndex"
                    :data-ui5-clipboard-row="clipboardPlugins && !entry.empty && !entry.groupHeader && !entry.summary ? entry.index : undefined"
                    :data-ui5-clipboard-column="clipboardPlugins ? columnIndex : undefined"
                    :data-ui5-clipboard-selected="clipboard.selected(entry.index, columnIndex) || undefined"
                    :aria-selected="clipboard.selected(entry.index, columnIndex) || undefined"
                    :class="[
                      layout.alignClass,
                      {
                        'sapUiTableCellLast': layout.isLast,
                        'ui5-grid-table-row-navigation-cell': layout.isLast && rowNavigationIndicators && !hasRowActions && !entry.empty && !entry.groupHeader && !entry.summary && rowSettingsNavigated(entry),
                      },
                    ]"
                    :role="entry.empty ? 'presentation' : 'gridcell'"
                    :aria-colindex="entry.empty ? undefined : columnIndex + (rowHeaderVisible ? 2 : 1)"
                    :aria-describedby="entry.empty ? undefined : rowSettingsDescriptionIds(entry)"
                    :data-ui5-row-index="entry.empty ? undefined : entry.index"
                    :data-ui5-group-row-index="entry.groupHeader ? entry.index : undefined"
                    tabindex="-1"
                    :style="layout.isLast && rowNavigationIndicators && !hasRowActions && rowSettingsNavigated(entry) ? layout.navigatedCellStyle : layout.cellStyle"
                    @click="!entry.empty && !entry.groupHeader && onCellClick($event, entry, layout.column, columnIndex)"
                    @contextmenu="!entry.empty && onCellContextMenu($event, entry, layout.column, columnIndex)"
                  >
                    <div
                      class="sapUiTableCellInner"
                      :class="{ sapUiTableFirstColumnCell: columnIndex === 0 && !rowHeaderVisible }"
                      :style="layout.innerStyle"
                    >
                      <div v-if="entry.tree && columnIndex === 0" class="ui5-grid-table-tree-cell" :style="{ paddingInlineStart: `${entry.tree.level - 1}rem` }">
                        <button
                          v-if="entry.tree.toggle"
                          type="button"
                          class="ui5-grid-table-tree-toggle"
                          tabindex="-1"
                          :aria-label="getListItemBaseMessage(treeLabelLanguage, entry.tree.expanded ? 'TREE_ITEM_COLLAPSE_NODE' : 'TREE_ITEM_EXPAND_NODE')"
                          @mousedown.prevent
                          @click.stop="entry.tree.toggle(); void focusDataCell(entry.index, layout.orderedIndex)"
                        >
                          <Ui5TreeItemExpander :item-id="getRowAdapterId(entry.slotIndex)" :expanded="entry.tree.expanded === true" />
                        </button>
                        <span v-else class="ui5-grid-table-tree-toggle" aria-hidden="true" />
                        <GridCellContent :column="layout.column" :entry="entry" :render-cell="cellContent" :set-control="setCellControl" :cell-slot="slots.cell" />
                      </div>
                      <span v-else-if="entry.aggregationTotal && columnIndex === 0" class="ui5-grid-aggregation-total">
                        {{ [aggregationView?.view.totalLabel, aggregationCellText(entry.row, layout.column.property)].filter(Boolean).join(' · ') }}
                      </span>
                      <span v-else-if="(entry.groupHeader || entry.aggregationTotal) && aggregationView?.view.measures.has(layout.column.property)" class="ui5-grid-aggregation-value">
                        {{ aggregationCellText(entry.row, layout.column.property) }}
                      </span>
                      <GridCellContent v-else-if="!entry.empty && !entry.groupHeader" :column="layout.column" :entry="entry" :render-cell="cellContent" :set-control="setCellControl" :cell-slot="slots.cell" />
                    </div>
                    <div v-if="layout.isLast && rowNavigationIndicators && !hasRowActions && !entry.empty && !entry.groupHeader && !entry.summary && rowSettingsNavigated(entry)" class="sapUiTableRowNavigated ui5-grid-table-row-navigation-indicator" aria-hidden="true" />
                  </td>
                  <td v-if="hasRowActions && !entry.empty && !entry.groupHeader && !entry.summary" class="sapUiTableCell sapUiTableRowActionCell" role="gridcell" :aria-colindex="columns.length + (rowHeaderVisible ? 2 : 1)" :aria-labelledby="`${tableDomId}-rowacthdr`" :aria-describedby="rowSettingsDescriptionIds(entry)" :data-ui5-row-index="entry.index" tabindex="-1" @click="onRowActionCellClick($event, entry)" @contextmenu="onRowContextMenu($event, entry)">
                    <slot v-if="hasRowActions" name="rowAction" :row="entry.row" :index="entry.index" :binding-context="contextForIndex(entry.index)">
                      <SlotContent v-if="rowActionTemplateValue" :render="() => rowActionTemplateValue!(rowTemplateContext(entry))" />
                    </slot>
                    <div v-if="rowSettingsNavigated(entry)" class="sapUiTableRowNavigated" aria-hidden="true" />
                  </td>
                  <td v-else-if="hasRowActions" class="sapUiTableCell sapUiTableRowActionCell" aria-hidden="true" />
                  <td v-if="renderDummyColumn" class="sapUiTableCellDummy" role="presentation" aria-hidden="true" />
                </tr>
              </tbody>
            </table>
          </div>
          <div
            v-if="rowModePlaceholderHeight > 0"
            class="sapUiTablePlaceholder"
            aria-hidden="true"
            :style="{ height: `${rowModePlaceholderHeight}px` }"
          />
        </div>
      </div>
      <div class="sapUiTableCtrlAfter sapUiSkipFocusFail" role="none" :tabindex="displayRows.length || localProps.columnHeaderVisible ? '0' : '-1'" />
      <div v-if="verticalScrollbarRequired" class="sapUiTableVSbContainer" aria-hidden="true">
        <div
          ref="verticalScrollbar"
          class="sapUiTableVSb"
          tabindex="-1"
          @scroll="onVerticalScrollbarScroll"
        >
          <div class="sapUiTableVSbContent" :style="{ height: `${verticalScrollContentHeight}px` }" />
        </div>
        <div
          v-if="localProps.showScrollHandle !== 'Off'"
          class="sapUiTableVScrHandle"
          :class="{ sapUiTableVScrHandleVisible: scrollHandleVisible, sapUiSizeCozy: tableDensity === 'cozy' }"
          role="none"
          aria-hidden="true"
          :style="{ top: `${scrollHandleTop}px` }"
          @pointerdown="onScrollHandlePointerDown"
        >
          <span>{{ scrollHandleLabel }}</span>
          <span class="sapUiTableVScrHandleGrip" />
        </div>
      </div>
      <div v-if="showNoDataMessage" :id="`${tableDomId}-noDataCnt`" class="sapUiTableCtrlEmpty" role="gridcell" :aria-labelledby="typeof renderedNoData === 'string' && !$slots.noData ? `${tableDomId}-noDataMsg` : undefined" data-sap-ui-table-acc-covered="overlay" :aria-hidden="showOverlayValue ? 'true' : undefined" aria-live="polite" tabindex="0">
        <slot name="noData">
          <span v-if="typeof renderedNoData === 'string'" :id="`${tableDomId}-noDataMsg`" class="sapUiTableCtrlEmptyMsg">
            <SlotContent :render="() => renderedNoData" />
          </span>
          <SlotContent v-else :render="() => renderedNoData" />
        </slot>
      </div>
      <div
        :id="`${tableDomId}-overlay`"
        class="sapUiTableOverlayArea"
        role="region"
        :aria-labelledby="overlayAriaLabelledBy"
        tabindex="0"
        :style="{ display: showOverlayValue ? 'block' : 'none' }"
      >
        &nbsp;
      </div>
    </div>
    <div v-if="footerValue || $slots.footer" class="sapUiTableFtr sapMTB" data-sap-ui-table-acc-covered="overlay" :aria-hidden="showOverlayValue ? 'true' : undefined">
      <slot name="footer">
        <SlotContent v-if="footerValue != null" :render="() => footerValue" />
      </slot>
    </div>
    <div
      v-if="cellFilterMenu"
      ref="cellFilterMenuElement"
      class="ui5-grid-table-cell-filter-menu sapUiMnu sapUiMnuNoIco sapUiMnuCozySupport"
      :class="{ sapUiSizeCompact: tableDensity === 'compact' }"
      role="menu"
      :aria-label="gridTableMessages.GRID_CELL_CONTEXT_MENU"
      :style="{ left: `${cellFilterMenu.left}px`, top: `${cellFilterMenu.top}px` }"
      @keydown.esc.prevent.stop="closeCellFilterMenu(true)"
    >
      <div class="sapUiMnuLst">
        <button type="button" class="sapUiMnuItm" role="menuitem" @click.stop="applyCellFilterMenuAction">
          <span class="sapUiMnuItmTxt">{{ gridTableMessages.TBL_FILTER }}</span>
        </button>
      </div>
    </div>
    <Teleport to="body">
      <div
        v-if="columnMenu"
        ref="columnMenuElement"
        class="ui5-grid-table-column-menu sapUiMnu sapUiTableColumnMenu sapUiMnuCozySupport sapUiShd"
        :class="{ sapUiSizeCompact: tableDensity === 'compact' }"
        tabindex="-1"
        :style="{ left: `${columnMenu.left}px`, top: `${columnMenu.top}px` }"
        @keydown="onColumnMenuKeydown"
      >
        <ul class="sapUiMnuLst sapUiMnuNoIco" role="menu" :aria-label="gridTableMessages.GRID_COLUMN_MENU">
          <li v-if="columnMenu.column.sortProperty && columnMenu.column.showSortMenuEntry !== false" tabindex="0" class="sapUiMnuItm" role="menuitem" @click.stop="applyColumnMenuSort('Ascending', $event)">
            <span class="sapUiMnuItmIco sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry['sort-ascending'].content" aria-hidden="true" style="font-family: 'SAP-icons'" />
            <span class="sapUiMnuItmTxt">{{ gridTableMessages.TBL_SORT_ASC }}</span>
          </li>
          <li v-if="columnMenu.column.sortProperty && columnMenu.column.showSortMenuEntry !== false" tabindex="0" class="sapUiMnuItm" role="menuitem" @click.stop="applyColumnMenuSort('Descending', $event)">
            <span class="sapUiMnuItmIco sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry['sort-descending'].content" aria-hidden="true" style="font-family: 'SAP-icons'" />
            <span class="sapUiMnuItmTxt">{{ gridTableMessages.TBL_SORT_DESC }}</span>
          </li>
          <template v-if="columnMenu.column.filterProperty && columnMenu.column.showFilterMenuEntry !== false">
            <li v-if="localProps.enableCustomFilter" tabindex="0" class="sapUiMnuItm" role="menuitem" @click.stop="applyColumnMenuCustomFilter">
              <span class="sapUiMnuItmIco sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry.filter.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
              <span class="sapUiMnuItmTxt">{{ gridTableMessages.TBL_FILTER_ITEM }}</span>
            </li>
            <label v-else class="sapUiMnuItm sapUiMnuTfItm sapUiMnuItmFilter">
              <span class="sapUiMnuItmIco sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry.filter.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
              <span class="sapUiMnuItmTxt">{{ gridTableMessages.TBL_FILTER }}</span>
              <input v-model="columnMenu.filterValue" class="sapUiMnuTfItemTf ui5-grid-table-column-menu-filter" type="text" :aria-label="gridTableMessages.TBL_FILTER" @keydown.enter.prevent="applyColumnMenuFilter">
              <button type="button" class="ui5-grid-table-column-menu-filter-apply" :aria-label="gridTableMessages.GRID_APPLY_FILTER" @click.stop="applyColumnMenuFilter">↵</button>
            </label>
          </template>
          <li v-if="enableGroupingValue && columnMenu.column.sortProperty" tabindex="0" class="sapUiMnuItm" role="menuitem" @click.stop="applyColumnMenuGroup">
            <span class="sapUiMnuItmTxt">{{ gridTableMessages.TBL_GROUP }}</span>
          </li>
          <li v-if="localProps.enableColumnFreeze" tabindex="0" class="sapUiMnuItm" role="menuitem" @click.stop="applyColumnMenuFreeze">
            <span class="sapUiMnuItmTxt">{{ indexOfColumn(columnMenu.column) + maxHeaderSpan(columnMenu.column) === computedFixedColumnCount ? gridTableMessages.TBL_UNFREEZE : gridTableMessages.TBL_FREEZE }}</span>
          </li>
          <li v-if="localProps.showColumnVisibilityMenu" tabindex="0" class="sapUiMnuItm" role="menuitem" aria-haspopup="menu" @click.stop="openColumnVisibilitySubmenu">
            <span class="sapUiMnuItmTxt">{{ gridTableMessages.TBL_COLUMNS }}</span>
            <span class="sapUiMnuItmSubmenuArrow" :data-sap-ui-icon-content="sapIconRegistry['navigation-right-arrow'].content" aria-hidden="true" />
          </li>
        </ul>
      </div>
      <div
        v-if="columnMenu?.view === 'columns'"
        ref="columnSubmenuElement"
        class="ui5-grid-table-column-menu ui5-grid-table-column-submenu sapUiMnu sapUiSubmenu sapUiMnuCozySupport sapUiShd"
        :class="{ sapUiSizeCompact: tableDensity === 'compact' }"
        tabindex="-1"
        :style="columnSubmenuStyle"
        @keydown="onColumnMenuKeydown"
      >
        <ul class="sapUiMnuLst sapUiMnuNoIco" role="menu" :aria-label="gridTableMessages.TBL_COLUMNS">
          <li
            v-for="(column, index) in registeredColumnList"
            :key="`column-visibility-${column.property}`"
            tabindex="0"
            class="sapUiMnuItm"
            :class="{ sapUiMnuItmFirst: index === 0 }"
            role="menuitemcheckbox"
            :aria-checked="column.visible !== false"
            @click.stop="toggleColumnVisibilityFromMenu(column)"
          >
            <span v-if="column.visible !== false" class="sapUiMnuItmVisibilityIcon sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry.accept.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
            <span class="sapUiMnuItmTxt">{{ column.name || ui5TableLabelText(column.label) }}</span>
          </li>
        </ul>
      </div>
    </Teleport>
    <div
      v-if="interactiveRowMode"
      ref="interactiveResizerElement"
      class="sapUiTableHeightResizer"
      :class="{ sapUiTableHeightResizerActive: interactiveResizerDragging || interactiveResizerMenuVisible }"
      role="separator"
      aria-orientation="horizontal"
      :title="gridTableMessages.TBL_RSZ_BTN_TOOLTIP"
      tabindex="0"
      :aria-labelledby="localProps.ariaLabelledBy[0]"
      :aria-valuemin="interactiveMinRowCount"
      :aria-valuemax="interactiveMaxRowCount"
      :aria-valuenow="visibleRowCount"
      @pointerdown="onInteractiveResizerPointerDown"
      @pointermove="onInteractiveResizerPointerMove"
      @pointerup="onInteractiveResizerPointerUp"
      @pointercancel="onInteractiveResizerPointerCancel"
      @keydown="onInteractiveResizerKeydown"
      @dblclick="onInteractiveResizerDoubleClick"
      @contextmenu.prevent="onInteractiveResizerContextMenu"
    >
      <div class="sapUiTableHeightResizerDecorationBefore" />
      <div role="presentation" class="sapUiTableHeightResizerGrip">
        <span class="sapUiIcon sapUiTableHeightResizerGripIcon" data-sap-ui-icon-content="&#xe1fb;" aria-hidden="true" style="font-family: 'SAP-icons'" />
      </div>
      <div class="sapUiTableHeightResizerDecorationAfter" />
    </div>
    <span class="sapUiInvisibleText sapUiTableHeightResizerAnnouncement" role="status" aria-live="polite">{{ interactiveResizerAnnouncement }}</span>
    <div
      v-if="interactiveResizerMenuVisible"
      class="ui5-grid-table-row-resizer-menu"
      role="menu"
      :style="{ left: `${interactiveResizerMenuPosition.left}px`, top: `${interactiveResizerMenuPosition.top}px` }"
      @keydown="onInteractiveResizerMenuKeydown"
    >
      <button v-for="item in interactiveResizerMenuItems" :key="item.action" type="button" role="menuitem" @click.stop="runInteractiveResizerMenuAction(item.action)">
        <span>{{ item.label }}</span><span class="ui5-grid-table-row-resizer-shortcut">{{ item.shortcut }}</span>
      </button>
    </div>
    <div class="sapUiTableOuterAfter" role="none" tabindex="0" />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="busyIndicatorSizeValue" class="ui5-grid-table-busy" :style="{ top: tableDensity === 'compact' ? '32px' : '44px' }" />
    <div
      v-if="rowModeValue && !interactiveRowMode && !verticalScrollbarRequired && horizontalScrollbarHeight === 0 && !footerValue && !$slots.footer"
      class="ui5-grid-table-bottom-right-border"
      aria-hidden="true"
    />
    <div
      v-if="blockedValue"
      :id="`${tableDomId}-blockedLayer`"
      ref="blockedLayerElement"
      class="sapUiBlockLayer sapUiBlockLayerOnly"
      tabindex="0"
    />
    <Ui5TreeTablePaging v-if="hierarchySource" :tree="hierarchy" :label-property="columns[0]?.property" />
  </div>
</template>

<style scoped>
[data-ui5-clipboard-selected] {
  box-shadow: inset 0 0 0 1px var(--sapContent_FocusColor);
  background: var(--sapList_SelectionBackgroundColor);
}

.sapUiTable {
  position: relative;
  z-index: 0;
}

:global(.sapUiSizeCozy .sapUiTable .sapUiTableExt > .sapMIBar) {
  height: 44px;
  min-height: 44px;
  padding-inline: 8px;
}

:global(.sapUiSizeCompact .sapUiTable .sapUiTableExt > .sapMIBar) {
  height: 32px;
  min-height: 32px;
  padding-inline: 8px;
}

:global(.sapUiSizeCondensed .sapUiTable .sapUiTableExt > .sapMIBar) {
  height: 44px;
  min-height: 44px;
  padding-inline: 8px;
}

:global(.sapUiTable .sapUiTableExt > .sapMIBar.sapMTB-Info-CTX) {
  padding-inline: 16px 8px;
}

.ui5-grid-table-bottom-right-border {
  position: absolute;
  z-index: 9999;
  inset-inline-end: 0;
  bottom: 0;
  width: 1px;
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  pointer-events: none;
}

.ui5-grid-table-resizer-active {
  z-index: 10000;
}

:global(.sapUiTableOverlay > div:not(.sapUiTableHiddenSizeDetector)) {
  position: relative;
}

:global(.sapUiTableOverlay > div:not(.sapUiTableHiddenSizeDetector)::after) {
  position: absolute;
  z-index: 11;
  top: -2px;
  right: 0;
  bottom: -2px;
  left: 0;
  background-color: color-mix(in srgb, var(--sapGroup_ContentBackground) 80%, transparent);
  content: '';
}

.sapUiTable.sapUiTableOverlay > .sapUiTableHiddenSizeDetector {
  position: absolute;
}

.sapUiTableOverlay .sapUiTableOuterBefore,
.sapUiTableOverlay .sapUiTableOuterAfter,
.sapUiTableOverlay .sapUiTableOverlayArea {
  display: block;
}

.sapUiTableOverlay .sapUiTableHdr,
.sapUiTableOverlay .sapUiTableTbr,
.sapUiTableOverlay .sapUiTableExt,
.sapUiTableOverlay .sapUiTableFtr,
.sapUiTableOverlay .sapUiTableColHdrCnt,
.sapUiTableOverlay .sapUiTableColRsz,
.sapUiTableOverlay .sapUiTableCCnt,
.sapUiTableOverlay .sapUiTableHSb {
  pointer-events: none;
  user-select: none;
}

.sapUiTableOverlay .sapUiTableOverlayArea {
  position: absolute;
  z-index: 12;
}

.ui5-grid-table-busy {
  position: absolute !important;
  z-index: 11;
  inset: 44px 0 0;
  pointer-events: auto;
}

.ui5-grid-table-scroll {
  flex: 1 1 0;
  min-width: 0;
  height: var(--ui5-vue-table-viewport-height);
  max-height: var(--ui5-vue-table-viewport-height);
  overflow-x: auto;
  overflow-y: hidden;
  border: 0;
  background-color: var(--sapList_Background);
  overscroll-behavior-x: contain;
  scrollbar-color: var(--sapScrollBar_FaceColor) var(--sapScrollBar_TrackColor);
  scrollbar-width: auto;
}

.ui5-grid-table-main {
  display: flex;
  align-items: stretch;
  width: 100%;
  min-width: 0;
}

.sapUiTableVSb {
  scrollbar-color: var(--sapScrollBar_FaceColor) var(--sapScrollBar_TrackColor);
  scrollbar-width: auto;
}

.sapUiTableVScrHandle {
  position: absolute;
  right: 100%;
  margin-right: 0.375rem;
  min-width: 4.375rem;
  max-width: max-content;
  height: 1.625rem;
  padding: 0 0.5rem;
  box-sizing: border-box;
  white-space: nowrap;
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
  font-weight: normal;
  text-align: left;
  color: var(--sapContent_ContrastTextColor);
  background-color: var(--sapIndicationColor_9_Background);
  border-radius: 0.25rem;
  box-shadow: var(--sapContent_Lite_Shadow);
  pointer-events: none;
  touch-action: none;
  opacity: 0;
  transform: translateY(-50%) translateX(10px);
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  z-index: 1;
}

.sapUiTableVScrHandle.sapUiTableVScrHandleVisible {
  pointer-events: auto;
  cursor: grab;
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}

.sapUiTableVScrHandle.sapUiTableVScrHandleVisible:active {
  cursor: grabbing;
}

.sapUiTableVScrHandle::after {
  content: '';
  position: absolute;
  top: 50%;
  right: -0.375rem;
  transform: translateY(-50%);
  border-top: 0.375rem solid transparent;
  border-bottom: 0.375rem solid transparent;
  border-left: 0.375rem solid var(--sapIndicationColor_9_Background);
}

.sapUiSizeCozy .sapUiTableVScrHandle,
.sapUiTableVScrHandle.sapUiSizeCozy {
  height: 2.25rem;
}

.sapUiTableVScrHandleGrip {
  font-family: SAP-icons;
  font-size: var(--sapFontSmallSize);
  color: var(--sapContent_ContrastTextColor);
}

.sapUiTableVScrHandleGrip::before {
  content: '\e1fa';
}

.ui5-grid-table-cell-filter-menu,
.ui5-grid-table-column-menu {
  position: fixed;
  z-index: 10;
  box-sizing: border-box;
  min-width: 11rem;
  padding: 0.25rem 0;
  border: 1px solid var(--sapPopover_BorderColor, var(--sapList_BorderColor));
  border-radius: var(--sapPopover_BorderCornerRadius, 0.75rem);
  background: var(--sapPopover_Background, var(--sapGroup_ContentBackground));
  box-shadow: var(--sapContent_Shadow2);
  color: var(--sapList_TextColor);
  outline: none;
}

.ui5-grid-table-column-menu {
  position: absolute;
  min-width: 5rem;
  padding: 0;
  border: 0;
  overflow: hidden;
  box-shadow: var(--sapContent_Shadow1);
  font-size: 0.875rem;
}

.ui5-grid-table-column-submenu {
  z-index: 20;
}

.ui5-grid-table-cell-filter-menu .sapUiMnuLst,
.ui5-grid-table-column-menu .sapUiMnuLst {
  display: block;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ui5-grid-table-cell-filter-menu .sapUiMnuItm,
.ui5-grid-table-column-menu .sapUiMnuItm {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  height: 2rem;
  padding: 0 0.75rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.ui5-grid-table-cell-filter-menu .sapUiMnuItm:hover,
.ui5-grid-table-cell-filter-menu .sapUiMnuItm:focus,
.ui5-grid-table-column-menu .sapUiMnuItm:hover,
.ui5-grid-table-column-menu .sapUiMnuItm:focus {
  background: var(--sapList_Hover_Background, #eaecee);
}

.ui5-grid-table-column-menu .sapUiMnuItm.sapUiMnuItmHov {
  background: var(--sapList_Hover_Background, #eaecee);
}

.ui5-grid-table-cell-filter-menu .sapUiMnuItm:focus-visible,
.ui5-grid-table-column-menu .sapUiMnuItm:focus-visible,
.ui5-grid-table-column-menu .sapUiMnuItm:focus {
  outline: 0.125rem solid var(--sapContent_FocusColor);
  outline-offset: -0.1875rem;
}

.ui5-grid-table-cell-filter-menu.sapUiSizeCozy .sapUiMnuItm,
.ui5-grid-table-column-menu.sapUiSizeCozy .sapUiMnuItm {
  height: 2.75rem;
}

.ui5-grid-table-column-menu .sapUiMnuItm {
  justify-content: flex-start;
  min-width: 0;
  height: 2.0625rem;
  padding-inline: 0.5rem;
  border-bottom: 1px solid transparent;
}

.ui5-grid-table-column-menu .sapUiMnuItmSubmenuArrow {
  box-sizing: border-box;
  flex: none;
  width: 1.75rem;
  margin-inline-start: auto;
  padding-inline-end: 0.25rem;
  color: var(--sapContent_NonInteractiveIconColor);
  font-size: 0.75rem;
  text-align: end;
}

.ui5-grid-table-column-menu .sapUiMnuItmSubmenuArrow::before {
  content: attr(data-sap-ui-icon-content);
  font-family: 'SAP-icons';
  font-size: 1rem;
}

.ui5-grid-table-column-menu .sapUiMnuItmVisibilityIcon {
  box-sizing: content-box;
  flex: none;
  width: 0.75rem;
  height: 2rem;
  margin-inline-start: 0.125rem;
  margin-inline-end: 0.625rem;
  color: var(--sapContent_NonInteractiveIconColor);
  font-size: 1rem;
  line-height: 2rem;
  text-align: center;
}

.ui5-grid-table-column-menu .sapUiMnuItmIco {
  flex: none;
  width: 1.25rem;
  margin-inline-end: 0.5rem;
  text-align: center;
}

.ui5-grid-table-column-menu .sapUiMnuItmFilter {
  gap: 0.5rem;
}

.ui5-grid-table-column-menu-filter {
  box-sizing: border-box;
  min-width: 0;
  width: 8rem;
  height: 1.625rem;
  border: 1px solid var(--sapField_BorderColor);
  border-radius: var(--sapField_BorderCornerRadius);
  background: var(--sapField_Background);
  color: var(--sapField_TextColor);
  font: inherit;
}

.ui5-grid-table-column-menu .sapUiMnuLst .sapUiMnuItm {
  border-bottom: 1px solid transparent;
}

.ui5-grid-table-column-menu-filter:focus {
  border-width: 0.125rem;
  outline: none;
}

.ui5-grid-table-column-menu-filter-apply {
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--sapButton_Lite_TextColor);
  cursor: pointer;
}

.ui5-grid-table-layout {
  display: flex;
  align-items: flex-start;
  width: 100%;
  min-width: 100%;
}

:global(.sapUiTable:not(.ui5-grid-table-horizontal-overflow) .ui5-grid-table-layout) {
  /* The scrollport reserves a 1px right border, while OpenUI5's inner table
     keeps the full outer width when its columns fit. */
  width: calc(100% + 1px);
  min-width: calc(100% + 1px);
}

:global(.sapUiTable:not(.ui5-grid-table-horizontal-overflow) .ui5-grid-table-scroll.sapUiTableHSb) {
  /* The columns fit, so the layout's extra 1px above must not show a native horizontal scrollbar
     (visible with classic scrollbars). It is flagged and scrollable again as soon as it truly overflows. */
  overflow-x: hidden;
}

.ui5-grid-table-scroll > .sapUiTablePlaceholder {
  position: relative;
  margin-top: 2px;
  box-shadow: 0 -1px 0 var(--sapList_HeaderBorderColor);
}

/* Keep this blank final row aligned with the native table's row boundary. */
.sapUiTableRowSelectors .ui5-grid-table-row-header {
  position: sticky;
  inset-inline-start: 0;
  display: block;
  z-index: 4;
  flex: 0 0 var(--ui5-vue-table-selector-width, 2rem);
  width: var(--ui5-vue-table-selector-width, 2rem);
  min-height: auto;
  overflow: hidden;
  background: var(--sapList_Background);
}

.sapUiTableGroupMode.sapUiTableRowSelectors .ui5-grid-table-row-header {
  overflow: visible;
}

.sapUiTableRowSelectors .ui5-grid-table-row-header-cell {
  position: static;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: var(--ui5-vue-table-selector-width, 2rem);
  height: var(--ui5-vue-table-header-area-height);
  min-height: var(--ui5-vue-table-header-area-height);
  padding: 0;
  border-right: 1px solid var(--sapList_BorderColor);
}

:global(.sapUiSizeCozy:not(.sapUiRtl) .sapUiTableCHdr .sapUiTableRowSelectionHeaderCell) {
  height: calc(var(--ui5-vue-table-header-area-height) - 1px);
  min-height: calc(var(--ui5-vue-table-header-area-height) - 1px);
  margin-bottom: 1px;
}

.ui5-grid-table-scroll .sapUiTableHeaderRow {
  background-color: var(--sapList_HeaderBackground);
}

.ui5-grid-table-row-header > .sapUiTableRow {
  display: block;
  width: var(--ui5-vue-table-selector-width, 2rem);
  height: var(--ui5-vue-table-row-height);
  min-height: var(--ui5-vue-table-row-height);
}

.ui5-grid-table-row-header .sapUiTableRowSelectionCell {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: var(--ui5-vue-table-selector-width, 2rem);
  min-width: var(--ui5-vue-table-selector-width, 2rem);
  height: var(--ui5-vue-table-row-height);
  min-height: var(--ui5-vue-table-row-height);
  padding: 0;
  border-right: 1px solid var(--sapList_BorderColor);
  border-bottom: 1px solid var(--sapList_BorderColor);
  cursor: pointer;
}

.sapUiTableRowHighlights .ui5-grid-table-row-header .sapUiTableRowHighlight {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  width: 0.375rem;
  height: auto;
  box-sizing: border-box;
  border-inline-end: 0;
}

.sapUiTableRowHighlights.sapUiTableCHdr::after {
  position: absolute;
  z-index: 5;
  inset-inline: 0;
  top: calc(var(--ui5-vue-table-header-area-height) - 1px);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

:global(.sapUiRtl .sapUiTableCHdr .sapUiTableCnt::after) {
  position: absolute;
  z-index: 5;
  inset-inline: 0;
  top: var(--ui5-vue-table-header-area-height);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

.sapUiTableRowHighlights.sapUiTableCHdr .sapUiTableRowSelectionHeaderCell {
  height: calc(var(--ui5-vue-table-header-area-height) - 1px);
  min-height: calc(var(--ui5-vue-table-header-area-height) - 1px);
  margin-bottom: 1px;
}

.sapUiTableRowActionCell {
  position: relative;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  height: var(--ui5-vue-table-row-height);
  min-height: var(--ui5-vue-table-row-height);
  max-height: var(--ui5-vue-table-row-height);
}

.sapUiTable.sapUiTableRowNavIndicator .sapUiTableDataCell.ui5-grid-table-row-navigation-cell {
  overflow: visible !important;
}

.sapUiTableRowNavIndicator:not(.sapUiTableRAct) .sapUiTableRowActionCell {
  min-width: 0.1875rem;
  padding: 0;
  pointer-events: none;
}

.sapUiTableRowNavigated {
  position: absolute;
  z-index: 4;
  top: 0;
  inset-inline-end: 0;
  width: 0.1875rem;
  height: 100%;
  background-color: var(--sapList_SelectionBorderColor);
}

.sapUiTableRowNavigated.ui5-grid-table-row-navigation-indicator {
  inset-inline-end: -0.125rem;
}

.sapUiTableRowHighlights.sapUiTableSelModeMultiToggle.sapUiTableRowSelectors
  .sapUiTableRowSelectable
  .sapUiTableRowSelectionCell::after {
  inset-inline-start: 0.4375rem;
  inset-inline-end: 0;
}

.ui5-grid-table-row-header > .sapUiTableRowSel > .sapUiTableRowSelectionCell {
  /* sap.ui.table: .sapUiTableRowSel > .sapUiTableCell — the row selector cell shares the selected row's blue border. */
  border-bottom-color: var(--sapList_SelectionBorderColor);
}

.ui5-grid-table-row-header > .sapUiTableLastRow > .sapUiTableRowSelectionCell {
  /* Match sap.ui.table's transparent bottom border on the final rendered row. */
  border-bottom-color: transparent;
}

.ui5-grid-table-row-header > .sapUiTableRow.sapUiTableRowSel {
  background-color: var(--sapList_SelectionBackgroundColor);
}

.sapUiTableGroupHeaderRow > .sapUiTableCell {
  background-color: var(--sapList_TableGroupHeaderBackground, var(--sapList_Background));
  border-bottom-color: var(--sapList_TableGroupHeaderBorderColor, var(--sapList_BorderColor));
}

.sapUiTableGroupHeaderRow > .sapUiTableRowSelectionCell,
.sapUiTableGroupHeaderRow > .sapUiTableDataCell {
  border-inline-end-color: transparent;
}

.sapUiTableSummaryRow > .sapUiTableCell {
  border-inline-start-color: transparent;
  border-inline-end-color: transparent;
}

.sapUiTableSummaryRow * {
  font-weight: bold !important;
}

.sapUiTableGroupIcon {
  display: none;
  position: absolute;
  inset-inline-start: var(--sapContent_FocusWidth, 0.125rem);
  top: var(--sapContent_FocusWidth, 0.125rem);
  bottom: var(--sapContent_FocusWidth, 0.125rem);
  max-width: calc(
    var(--_sap_ui_table_GroupHeaderMaxWidth, 100vw) - var(--CalculatedGroupIndent, 0px) -
      var(--sapContent_FocusWidth, 0.125rem) * 2
  );
  padding-right: 40px;
  z-index: 1;
  box-sizing: border-box;
}

.sapUiTableGroupMode .sapUiTableGroupHeaderRow > .sapUiTableRowSelectionCell > .sapUiTableGroupIcon {
  display: flex;
  align-items: center;
}

.sapUiTableGroupIcon::before {
  display: block;
  flex: 0 0 var(--ui5-vue-table-selector-width, 2rem);
  width: var(--ui5-vue-table-selector-width, 2rem);
  margin-left: calc(var(--sapContent_FocusWidth, 0.125rem) * -1);
  margin-right: var(--sapContent_FocusWidth, 0.125rem);
  color: var(--sapContent_IconColor);
  font-family: var(--sapContent_IconFontFamily);
  font-size: 0.75rem;
  text-align: center;
  vertical-align: middle;
}

.sapUiTableGroupIconOpen::before {
  content: '\e1e2';
}

.sapUiTableGroupIconClosed::before {
  content: '\e066';
}

.sapUiTableGroupHeaderText {
  overflow: hidden;
  flex: 1 1 0;
  color: var(--sapList_TextColor);
  font-size: var(--sapFontSize, 0.875rem);
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sapUiTableVScr .ui5-grid-table-scroll {
  /* Keep the content viewport as wide as SAPUI5's clipped table while reserving its scrollbar edge. */
  margin-inline-end: 16px;
}

.sapUiRtl .sapUiTableVScr .sapUiTableVSbContainer {
  right: auto;
  left: 0;
  border-left: 0;
  border-right: 1px solid var(--sapList_BorderColor);
}

.sapUiSizeCompact .sapUiTableVScr:not(.ui5-grid-table-explicit-row-mode) .ui5-grid-table-main,
.sapUiSizeCondensed .sapUiTableVScr:not(.ui5-grid-table-explicit-row-mode) .ui5-grid-table-main,
.sapUiRtl .sapUiTableVScr:not(.ui5-grid-table-explicit-row-mode) .ui5-grid-table-main {
  min-height: calc(var(--ui5-vue-table-viewport-height) + 1px);
}

.sapUiSizeCompact .sapUiTableVScr:not(.ui5-grid-table-explicit-row-mode) .ui5-grid-table-scroll,
.sapUiSizeCondensed .sapUiTableVScr:not(.ui5-grid-table-explicit-row-mode) .ui5-grid-table-scroll,
.sapUiRtl .sapUiTableVScr:not(.ui5-grid-table-explicit-row-mode) .ui5-grid-table-scroll {
  min-height: calc(var(--ui5-vue-table-viewport-height) + 1px);
}

.sapUiSizeCompact .sapUiTableVScr .sapUiTableVSb,
.sapUiSizeCondensed .sapUiTableVScr .sapUiTableVSb {
  top: calc(var(--ui5-vue-table-header-area-height) + var(--ui5-vue-table-fixed-top-height, 0px));
}

.sapUiSizeCompact .sapUiTableVScr.ui5-grid-table-explicit-row-mode .sapUiTableVSb,
.sapUiSizeCondensed .sapUiTableVScr.ui5-grid-table-explicit-row-mode .sapUiTableVSb {
  top: calc(var(--ui5-vue-table-header-area-height) + var(--ui5-vue-table-fixed-top-height, 0px) - 1px);
}

.sapUiRtl .sapUiTableVScr .sapUiTableVSb {
  right: 0;
  left: 0;
  top: calc(var(--ui5-vue-table-header-area-height) + var(--ui5-vue-table-fixed-top-height, 0px));
}

.sapUiRtl .sapUiTableVScr .ui5-grid-table-scroll {
  margin-left: 17px;
  margin-right: 0;
}

.sapUiRtl .sapUiTableRowSelectors .ui5-grid-table-row-header {
  position: relative;
  inset-inline-start: auto;
}

.sapUiRtl .sapUiTable .sapUiTableCell {
  border-right: 0;
  border-left: 1px solid var(--sapList_BorderColor);
}

.sapUiRtl .sapUiTable .ui5-grid-table-default-cell-text {
  text-align: right;
}

.sapUiRtl .ui5-grid-table-scroll.sapUiTableHSb {
  border-right: 0;
  border-left: 1px solid transparent;
  box-shadow: inset 1px 0 0 transparent;
  border-bottom: 0;
  background-image:
    linear-gradient(var(--sapList_HeaderBorderColor), var(--sapList_HeaderBorderColor)),
    linear-gradient(var(--sapList_HeaderBorderColor), var(--sapList_HeaderBorderColor));
  background-position:
    right 0 top calc(var(--ui5-vue-table-header-area-height) - 1px),
    left 0 top var(--ui5-vue-table-header-area-height);
  background-size:
    1px 1px,
    1px 1px;
}

:global(.sapUiTable .sapUiTableCnt::before) {
  position: absolute;
  z-index: 5;
  inset-inline: 0;
  bottom: var(--ui5-vue-table-horizontal-scrollbar-height, 0px);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

:global(.sapUiTable.sapUiTableVScr .sapUiTableCnt::before) {
  inset-inline-end: 17px;
}

.sapUiTableVSbContainer {
  top: 0;
  bottom: 0;
}

.ui5-grid-table-layout > table {
  flex: 0 0 auto;
  min-width: 100%;
  width: fit-content;
  overflow: clip;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
}

:global(.sapUiTable.ui5-grid-table-explicit-row-mode .ui5-grid-table-layout > table) {
  overflow: visible;
}

:global(.sapUiTable.sapUiTableRowHighlights .ui5-grid-table-layout > table) {
  overflow: visible;
}

:global(.sapUiTable.sapUiTableCHdr.sapUiTableGroupMode .ui5-grid-table-layout > table) {
  overflow: visible;
}

.sapUiTableVSb {
  top: calc(var(--ui5-vue-table-header-area-height) + var(--ui5-vue-table-fixed-top-height, 0px) - 0.0625rem);
  bottom: calc(var(--ui5-vue-table-fixed-bottom-height, 0px) + var(--ui5-vue-table-horizontal-scrollbar-height, 0px));
  max-height: none;
}

.ui5-grid-table-scroll.sapUiTableHSb {
  display: block;
  position: relative;
  min-width: 0;
  height: var(--ui5-vue-table-viewport-height);
  box-sizing: border-box;
  background: var(--sapList_Background);
  /* Match sap/ui/table/themes/base/Scrolling.less: the scrollbar border
     reserves one pixel in the horizontal scrollport client width. */
  border-right: 1px solid transparent;
  box-shadow: inset -1px 0 transparent;
  box-shadow: none;
  background-image: linear-gradient(var(--sapList_HeaderBorderColor), var(--sapList_HeaderBorderColor));
  background-repeat: no-repeat;
  background-position: right 0 top calc(var(--ui5-vue-table-header-area-height) - 1px);
  background-size: 1px 1px;
  background-origin: border-box;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
}

:global(
  .sapUiTable.ui5-grid-table-explicit-row-mode:not(.sapUiTableRowHighlights) .ui5-grid-table-scroll.sapUiTableHSb
) {
  background-position: right 0 top calc(var(--ui5-vue-table-header-area-height) - 1px);
}

:global(.sapUiTable.ui5-grid-table-explicit-row-mode.sapUiTableVScr .ui5-grid-table-scroll.sapUiTableHSb) {
  border-right: 1px solid transparent;
  box-shadow: none;
}

.sapUiTableRowHighlights .ui5-grid-table-scroll.sapUiTableHSb {
  background-image:
    linear-gradient(var(--sapList_HeaderBorderColor), var(--sapList_HeaderBorderColor)),
    linear-gradient(var(--sapList_HeaderBorderColor), var(--sapList_HeaderBorderColor));
  background-position:
    right 0 top calc(var(--ui5-vue-table-header-area-height) - 1px),
    right 0 bottom 0;
  background-size:
    1px 1px,
    1px 1px;
}

.ui5-grid-table-scroll.sapUiTableHSb::-webkit-scrollbar,
.sapUiTableVSb::-webkit-scrollbar {
  background-color: var(--sapScrollBar_TrackColor);
}

.ui5-grid-table-scroll.sapUiTableHSb::-webkit-scrollbar:horizontal {
  height: 1rem;
}

.sapUiTableVSb::-webkit-scrollbar:vertical {
  width: 1rem;
}

.ui5-grid-table-scroll.sapUiTableHSb::-webkit-scrollbar-thumb:horizontal,
.sapUiTableVSb::-webkit-scrollbar-thumb:vertical {
  background-color: var(--sapScrollBar_FaceColor);
}

.ui5-grid-table-scroll.sapUiTableHSb::-webkit-scrollbar-thumb:horizontal {
  border-top: 0.25rem solid var(--sapScrollBar_TrackColor) !important;
  border-bottom: 0.25rem solid var(--sapScrollBar_TrackColor) !important;
}

.sapUiTableVSb::-webkit-scrollbar-thumb:vertical {
  border-left: 0.25rem solid var(--sapScrollBar_TrackColor) !important;
  border-right: 0.25rem solid var(--sapScrollBar_TrackColor) !important;
}

.ui5-grid-table-scroll th,
.ui5-grid-table-scroll td {
  white-space: nowrap;
}

.ui5-grid-table-scroll th.sapUiTableHeaderCell {
  position: relative;
  box-sizing: border-box;
  text-align: start;
  min-height: var(--ui5-vue-table-header-height, var(--ui5-vue-table-row-height));
  padding: 0;
  vertical-align: middle;
  font-weight: normal;
  border-bottom: 0;
}

/* The headerRow slot row (Ui5DataTable filter fields): controls sit inside the column, like cell editors. */
.ui5-grid-table-scroll th.ui5-grid-table-header-extra-cell {
  padding: 0.25rem 0.375rem;
}

.ui5-grid-table-header-extra-inner {
  display: block;
  overflow: visible;
  white-space: normal;
}

.ui5-grid-table-scroll .sapUiTableColHdrTr,
.ui5-grid-table-scroll .sapUiTableTr,
.ui5-grid-table-scroll td.sapUiTableDataCell {
  height: var(--ui5-vue-table-row-height);
}

:global(.ui5-grid-table-scroll tr.sapUiTableContentRow) {
  /* SAP applies a fixed row height. The row-sized, clipped cell wrappers
     below keep slot content from becoming the table row's intrinsic height. */
  height: var(--ui5-vue-table-row-height);
}

:global(.ui5-grid-table-scroll .sapUiTableRowLastFixedTop > .sapUiTableCell),
:global(.ui5-grid-table-scroll .sapUiTableRowLastScrollable > .sapUiTableCell) {
  border-bottom-color: #989898;
}

/* OpenUI5 uses the fixed-table border color to separate the data area from dummy cells. */
:global(.ui5-grid-table-scroll thead .sapUiTableCellDummy) {
  border-bottom: 0;
  border-left: 1px solid rgb(152 152 152);
}

:global(.sapUiRtl .ui5-grid-table-scroll thead .sapUiTableCellDummy) {
  border-bottom: 0;
}

:global(.sapUiTable.ui5-grid-table-explicit-row-mode .ui5-grid-table-scroll thead .sapUiTableCellDummy) {
  position: relative;
  border-bottom: 0;
}

:global(.sapUiTable.ui5-grid-table-explicit-row-mode .ui5-grid-table-scroll thead .sapUiTableCellDummy::after) {
  position: absolute;
  inset-inline: 0;
  top: 100%;
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

:global(.sapUiRtl .sapUiTableCHdr .ui5-grid-table-row-header-cell) {
  position: relative;
}

:global(.sapUiRtl .sapUiTableCHdr .ui5-grid-table-row-header-cell::after) {
  position: absolute;
  inset-inline: 0;
  top: 100%;
  width: calc(100% + 1px);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

:global(.sapUiSizeCozy:not(.sapUiRtl) .sapUiTableCHdr .ui5-grid-table-row-header-cell) {
  position: relative;
}

:global(.sapUiSizeCozy:not(.sapUiRtl) .sapUiTableCHdr .ui5-grid-table-row-header-cell::after) {
  position: absolute;
  inset-inline: 0;
  top: 100%;
  width: calc(100% + 1px);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

:global(.sapUiSizeCompact:not(.sapUiRtl) .sapUiTableCHdr .ui5-grid-table-row-header-cell),
:global(.sapUiSizeCondensed:not(.sapUiRtl) .sapUiTableCHdr .ui5-grid-table-row-header-cell) {
  position: relative;
  margin-bottom: 1px;
}

/* The selector margin and the data body's top offset both reserve the header separator. */
:global(
  :is(.sapUiSizeCompact, .sapUiSizeCondensed):not(.sapUiRtl)
    .sapUiTableCHdr:not(.sapUiTableGroupMode):not(.sapUiTableRowHighlights)
    .ui5-grid-table-row-header-cell
) {
  height: var(--ui5-vue-table-header-content-height);
  min-height: var(--ui5-vue-table-header-content-height);
}

:global(.sapUiSizeCompact:not(.sapUiRtl) .sapUiTableCHdr .ui5-grid-table-row-header-cell::after),
:global(.sapUiSizeCondensed:not(.sapUiRtl) .sapUiTableCHdr .ui5-grid-table-row-header-cell::after) {
  position: absolute;
  inset-inline: 0;
  top: 100%;
  width: calc(100% + 1px);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

:global(.ui5-grid-table-scroll tbody .sapUiTableContentRow > .sapUiTableCellDummy) {
  background-color: var(--sapList_Background) !important;
  border-left: 1px solid rgb(152 152 152);
}

:global(
  .sapUiTable.ui5-grid-table-horizontal-overflow:not(.sapUiTableVScr) .ui5-grid-table-scroll .sapUiTableCellDummy
) {
  border-left: 0;
}

:global(.ui5-grid-table-scroll td.sapUiTableDataCell) {
  position: relative;
  box-sizing: border-box;
  height: var(--ui5-vue-table-row-height);
  min-height: var(--ui5-vue-table-row-height);
  max-height: var(--ui5-vue-table-row-height);
  overflow: hidden;
  vertical-align: middle;
  white-space: nowrap;
}

.ui5-grid-table-scroll .sapUiTableColHdrTr {
  height: var(--ui5-vue-table-header-height, var(--ui5-vue-table-row-height));
}

.ui5-grid-table-scroll thead {
  height: var(--ui5-vue-table-header-height, var(--ui5-vue-table-row-height));
  border-bottom: 0;
}

:global(.sapUiTableCHdr .ui5-grid-table-scroll thead .sapUiTableHeaderCell) {
  border-bottom: 0;
  box-shadow: none;
}

:global(
  .sapUiTableCHdr:not(.sapUiTableRowHighlights):not(.ui5-grid-table-explicit-row-mode):not(.sapUiRtl)
    .sapUiTableCnt::after
) {
  position: absolute;
  z-index: 5;
  inset-inline: 0;
  top: var(--ui5-vue-table-header-content-height);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

/* Cozy: the header area includes the 1px header line (like the row selector header cell and the vertical scrollbar
   above), so the line is its last pixel instead of overlapping the first row. */
:global(
  .sapUiSizeCozy
    .sapUiTableCHdr:not(.sapUiTableRowHighlights):not(.ui5-grid-table-explicit-row-mode):not(.sapUiRtl)
    .sapUiTableCnt::after
) {
  top: calc(var(--ui5-vue-table-header-area-height) - 1px);
}

:global(.ui5-grid-table-explicit-row-mode.sapUiTableCHdr .ui5-grid-table-scroll thead) {
  border-bottom: 0;
}

:global(
  .ui5-grid-table-explicit-row-mode.sapUiTableCHdr
    .ui5-grid-table-scroll
    thead
    tr:last-child
    .sapUiTableHeaderCell:last-child
) {
  position: relative;
}

:global(.ui5-grid-table-explicit-row-mode.sapUiTableCHdr:not(.sapUiRtl) .sapUiTableCnt::after) {
  position: absolute;
  z-index: 5;
  inset-inline-start: 0;
  top: calc(var(--ui5-vue-table-header-area-height) - 1px);
  width: var(--ui5-vue-table-header-separator-width, 100%);
  height: 1px;
  background: var(--sapList_HeaderBorderColor);
  content: '';
  pointer-events: none;
}

/* OpenUI5 places the fixed column-header border between the header and first data row. */
:global(.sapUiTableCHdr .ui5-grid-table-scroll tbody) {
  position: relative;
  top: 1px;
}

:global(
  .sapUiTableCHdr.sapUiTableGroupMode:not(.sapUiTableRowHighlights):not(.ui5-grid-table-explicit-row-mode):not(
      .sapUiRtl
    )
    .sapUiTableCnt::after
) {
  top: calc(var(--ui5-vue-table-header-area-height) - 1px);
}

.sapUiTableCHdr.sapUiTableGroupMode.sapUiTableRowSelectors .ui5-grid-table-row-header > .sapUiTableRow {
  position: relative;
  top: -1px;
}

.sapUiTableCHdr.sapUiTableGroupMode.sapUiTableRowSelectors .ui5-grid-table-select-all::after {
  transform: translateY(-1px);
}

:global(.sapUiRtl .sapUiTableCHdr .ui5-grid-table-row-header > .sapUiTableRow) {
  position: relative;
  top: 1px;
}

:global(.sapUiTable:not(.sapUiTableVScr) .ui5-grid-table-scroll .sapUiTableHeaderCell:last-child),
:global(.sapUiTable:not(.sapUiTableVScr) .ui5-grid-table-scroll .sapUiTableTr > td:last-child) {
  border-right: 0;
}

.ui5-grid-table-scroll th.sapUiTableHeaderDataCell > .sapUiTableCellInner {
  padding: 0 0.5rem;
}

.ui5-grid-table-scroll th.sapUiTableHeaderDataCell {
  padding: 7px 0;
}

:global(.ui5-grid-table-scroll .sapUiTableCellInner) {
  box-sizing: border-box;
}

/* sap.ui.table gives every row a fixed height. Absolutely positioning the cell
   content keeps even wrapping custom templates from increasing native table
   row height; the fixed viewport clips any content beyond the cell. */
:global(.ui5-grid-table-scroll .sapUiTableDataCell > .sapUiTableCellInner) {
  position: absolute !important;
  inset: 0 !important;
  transform: translateY(0.5px);
  display: flex;
  align-items: center;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  width: 100%;
  height: var(--ui5-vue-table-cell-content-height);
  max-height: var(--ui5-vue-table-cell-content-height);
  padding: 0 0.5rem;
  overflow: hidden;
  contain: size;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(.ui5-grid-table-scroll .sapUiTableDataCell > .sapUiTableCellInner > *) {
  box-sizing: border-box;
  min-width: 0;
  max-width: 100%;
}

/* Keep SAP's select arrow centered when a table row is shorter than the
   control's normal line box. The cell clips its contents at the fixed row edge. */
:global(.ui5-grid-table-scroll .sapUiTableDataCell .sapMSltArrow) {
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1 !important;
}

:global(.ui5-grid-table-scroll .sapUiTableDataCell .sapMSltArrow::before) {
  line-height: 1;
}

/* sap.m.Text with wrapping=false truncates inside the SAP cell width. */
:global(.ui5-grid-table-scroll .sapUiTableDataCell > .sapUiTableCellInner > .sapMTextNoWrap) {
  display: inline-block;
  white-space: nowrap !important;
  overflow-wrap: normal !important;
  word-break: normal !important;
  word-wrap: normal !important;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* The Basic sample binds sap.m.Text with wrapping=false. Keep that contract on
   the rendered default cell even when app utility selectors target sapMText. */
:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > .ui5-grid-table-default-cell-text) {
  display: inline-block !important;
  box-sizing: border-box !important;
  width: auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 0 !important;
  max-height: none !important;
  line-height: normal !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  overflow-wrap: normal !important;
  word-break: normal !important;
  word-wrap: normal !important;
}

:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > .ui5-grid-table-default-cell-text),
:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > .sapMLabel) {
  position: relative !important;
  top: 0.8px !important;
}

:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > .sapUiUfdCurrency) {
  position: relative !important;
  top: 0.5px !important;
}

/* sap.ui.table keeps the row fixed and clips the cell inner at the row height. */
:global(.sapUiTable .sapUiTableCtrl tbody > tr.sapUiTableContentRow) {
  height: var(--ui5-vue-table-row-height) !important;
  max-height: var(--ui5-vue-table-row-height) !important;
}

:global(.sapUiTable .sapUiTableCtrl tbody > tr.sapUiTableContentRow > td.sapUiTableDataCell) {
  height: var(--ui5-vue-table-row-height) !important;
  min-height: var(--ui5-vue-table-row-height) !important;
  max-height: var(--ui5-vue-table-row-height) !important;
  overflow: hidden !important;
  white-space: nowrap !important;
}

:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner) {
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  min-width: 0 !important;
  min-height: 0 !important;
  width: 100% !important;
  height: var(--ui5-vue-table-cell-content-height) !important;
  max-height: var(--ui5-vue-table-cell-content-height) !important;
  top: 0.5px !important;
  transform: none !important;
  overflow: hidden !important;
  contain: size !important;
  white-space: nowrap !important;
  text-overflow: ellipsis !important;
}

:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > *) {
  box-sizing: border-box !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: 100% !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  overflow-wrap: normal !important;
  word-break: normal !important;
  word-wrap: normal !important;
}

:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > .sapMInputBase) {
  position: relative;
  top: 0.5px;
}

:global(.sapUiSizeCozy .sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner) {
  top: 2px !important;
  transform: none !important;
}

:global(
  .sapUiSizeCozy
    .sapUiTable.ui5-grid-table-explicit-row-mode
    .sapUiTableCtrl
    td.sapUiTableDataCell
    > .sapUiTableCellInner
) {
  top: 0.25px !important;
}

:global(.sapUiSizeCozy .sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > .sapMInputBase) {
  top: 0 !important;
  transform: none !important;
}

:global(
  .sapUiSizeCondensed
    .sapUiTable
    .sapUiTableCtrl
    td.sapUiTableDataCell
    > .sapUiTableCellInner
    > .ui5-grid-table-default-cell-text
) {
  line-height: 1.5rem !important;
}

:global(.sapUiSizeCondensed .sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner > .sapMInputBase) {
  top: 0 !important;
  transform: none !important;
}

/* A nested sap.m.Text or custom label can set white-space: pre-line itself,
   which bypasses the cell's inherited nowrap rule and makes native table rows
   grow to their content. Keep all cell descendants on one line as SAP's grid
   cell renderer does; the fixed-height cell wrapper clips the overflow. */
:global(.sapUiTable .sapUiTableCtrl td.sapUiTableDataCell > .sapUiTableCellInner *) {
  white-space: nowrap !important;
  overflow-wrap: normal !important;
  word-break: normal !important;
  word-wrap: normal !important;
}

.ui5-grid-table-column-resizer {
  position: absolute;
  z-index: 2;
  top: 0;
  right: 0;
  width: 0.375rem;
  height: var(--ui5-vue-table-header-height, var(--ui5-vue-table-row-height));
  cursor: col-resize;
  touch-action: none;
}

.sapUiTableColRsz {
  position: absolute;
  z-index: 3;
  top: 0;
  bottom: 1rem;
  left: -5px;
  width: 5px;
  margin-left: -4px;
  box-sizing: border-box;
  cursor: col-resize;
  pointer-events: none;
}

.sapUiTableColRsz.sapUiTableColRszActive {
  z-index: 5;
  margin: 0 -12px;
  padding: 0 12px;
  background: linear-gradient(
    to left,
    transparent 0% 40%,
    var(--sapButton_Active_Background, #0854a0) 40% 60%,
    transparent 60%
  );
  opacity: 1;
}

.ui5-grid-table-column-resizer:focus-visible {
  outline: var(--sapContent_FocusWidth, 0.125rem) solid var(--sapContent_FocusColor, #0057d2);
}

.sapUiTableHeightResizer {
  position: relative;
  display: flex;
  height: 1rem;
  align-items: center;
  justify-content: center;
  border-top: 0.0625rem solid var(--sapGroup_ContentBorderColor);
  border-bottom: 0.0625rem solid var(--sapGroup_ContentBorderColor);
  background-color: var(--sapContent_ForegroundColor);
  cursor: row-resize;
  touch-action: none;
}

.sapUiTableHeightResizerDecorationBefore,
.sapUiTableHeightResizerDecorationAfter {
  width: 4rem;
  height: 1rem;
  background-size: 100% 0.0625rem;
  background-repeat: no-repeat;
  background-position: center;
}

.sapUiTableHeightResizerDecorationBefore {
  background-image: linear-gradient(to left, var(--sapGroup_ContentBorderColor), transparent);
}

.sapUiTableHeightResizerDecorationAfter {
  background-image: linear-gradient(to right, var(--sapGroup_ContentBorderColor), transparent);
}

.sapUiTableHeightResizerGrip {
  position: relative;
  z-index: 1;
  width: 2rem;
  height: 1.5rem;
  color: var(--sapButton_Lite_TextColor);
  line-height: 1.5rem;
}

.sapUiTableHeightResizerGripIcon {
  display: inline-block;
  box-sizing: border-box;
  width: 1.625rem;
  height: 1.5rem;
  margin-left: 3px;
  border: var(--sapButton_BorderWidth) solid var(--sapButton_Lite_BorderColor);
  border-radius: var(--sapButton_BorderCornerRadius);
  background: var(--sapButton_Lite_Background);
  cursor: row-resize;
  line-height: calc(1.5rem - var(--sapButton_BorderWidth) - var(--sapButton_BorderWidth));
  text-align: center;
}

.sapUiTableHeightResizer:hover .sapUiTableHeightResizerDecorationBefore,
.sapUiTableHeightResizer:hover .sapUiTableHeightResizerDecorationAfter,
.sapUiTableHeightResizerActive .sapUiTableHeightResizerDecorationBefore,
.sapUiTableHeightResizerActive .sapUiTableHeightResizerDecorationAfter {
  flex-grow: 1;
  transition: all 0.1s ease-in;
}

.sapUiTableHeightResizer:focus {
  outline: none;
}

.sapUiTableHeightResizer:focus::after {
  position: absolute;
  inset: 0;
  border: var(--sapContent_FocusWidth) var(--sapContent_FocusStyle) var(--sapContent_FocusColor);
  content: '';
}

.sapUiTableHeightResizer:hover .sapUiTableHeightResizerGripIcon,
.sapUiTableHeightResizerActive .sapUiTableHeightResizerGripIcon {
  background: var(--sapButton_Lite_Background);
  border-color: var(--sapButton_Lite_BorderColor);
}

.sapUiTableHeightResizerActive .sapUiTableHeightResizerDecorationBefore {
  background-image: linear-gradient(
    to left,
    var(--sapContent_Selected_ForegroundColor),
    var(--sapContent_Selected_ForegroundColor)
  );
}

.sapUiTableHeightResizerActive .sapUiTableHeightResizerDecorationAfter {
  background-image: linear-gradient(
    to right,
    var(--sapContent_Selected_ForegroundColor),
    var(--sapContent_Selected_ForegroundColor)
  );
}

:global(.sapUiTable:has(.sapUiTableHeightResizerActive)) {
  z-index: 10000;
}

.ui5-grid-table-row-resizer-menu {
  position: fixed;
  z-index: 10001;
  min-width: 12rem;
  padding: 0.25rem 0;
  border: 0.0625rem solid var(--sapGroup_ContentBorderColor);
  border-radius: var(--sapPopover_BorderCornerRadius, var(--sapElement_BorderCornerRadius));
  background: var(--sapGroup_ContentBackground);
  box-shadow: var(--sapContent_Shadow0, 0 0.25rem 0.75rem rgb(0 0 0 / 20%));
}

.ui5-grid-table-row-resizer-menu button {
  display: flex;
  width: 100%;
  min-height: 2.5rem;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 0 0.75rem;
  border: 0;
  background: transparent;
  color: var(--sapTextColor);
  cursor: pointer;
  font: inherit;
  text-align: left;
}

.ui5-grid-table-row-resizer-menu button:hover,
.ui5-grid-table-row-resizer-menu button:focus-visible {
  outline: none;
  background: var(--sapList_Hover_Background);
}

.ui5-grid-table-row-resizer-shortcut {
  color: var(--sapContent_LabelColor);
  white-space: nowrap;
}

.ui5-grid-table-scroll .sapUiTableCellLast {
  /* SAPUI5 keeps the last cell's 1px border box and only makes its line transparent. */
  border-inline-end-color: transparent;
}

:global(.sapUiTable:not(.sapUiTableVScr) .ui5-grid-table-scroll .sapUiTableCellLast) {
  /* OpenUI5 removes this border without a vertical scrollbar; retaining it adds 1px to scrollWidth. */
  border-inline-end: 0;
}

.ui5-grid-table-select-all {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.sapUiTableCHdr.ui5-grid-table-headerless-selection .ui5-grid-table-row-header > .ui5-grid-table-row-header-cell {
  height: var(--ui5-vue-table-header-area-height);
  min-height: var(--ui5-vue-table-header-area-height);
  margin-block-end: 0;
  border: 0;
  background: var(--sapList_Background);
}

.sapUiTableCHdr.ui5-grid-table-headerless-selection .ui5-grid-table-row-header > .ui5-grid-table-row-header-cell::after,
.sapUiTableCHdr.ui5-grid-table-headerless-selection .sapUiTableCnt::after {
  content: none;
}

.ui5-grid-table-selection-header-label {
  position: sticky;
  inset-inline-start: 0;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  height: calc(var(--ui5-vue-table-header-area-height) - 1px);
  padding-inline: 0.5rem;
  color: var(--sapList_TextColor);
  background: var(--sapList_Background);
}

.ui5-grid-table-selection-header-only .sapUiTableHeaderSelector > .ui5-grid-table-select-all.sapUiTableCheckBox::after {
  top: 0;
  bottom: 0;
}

:global(
  .sapUiSizeCozy:not(.sapUiRtl) .sapUiTableHeaderSelector > .ui5-grid-table-select-all.sapUiTableCheckBox::after
) {
  top: auto;
  bottom: 13px;
}

.sapUiTableRowSelectionCell {
  cursor: pointer;
}

/* Without a density class the theme sizes the header selector for compact, while the rows use the cozy width. */
.ui5-grid-table-implicit-density.sapUiTableRowSelectors .ui5-grid-table-row-header > .ui5-grid-table-row-header-cell {
  width: var(--ui5-vue-table-selector-width, 2rem);
}

.ui5-grid-table-implicit-density .sapUiTableHeaderSelector > .ui5-grid-table-select-all.sapUiTableCheckBox::after {
  top: 0;
  bottom: 0;
}

.sapUiTableSelModeMultiToggle.sapUiTableRowSelectors .sapUiTableRowSelectable .sapUiTableRowSelectionCell::after {
  display: flex;
  justify-content: center;
  align-items: center;
  text-align: center;
  content: '';
  width: 1rem;
  height: 1rem;
  font-family: var(--sapContent_IconFontFamily);
  font-size: 0.625rem;
  border-radius: var(--sapField_BorderCornerRadius);
  border: var(--sapField_BorderWidth) var(--sapField_Selector_BorderStyle) var(--sapField_BorderColor);
  background-color: var(--sapField_Background);
  color: var(--sapContent_Selected_ForegroundColor);
  box-sizing: border-box;
  margin: auto;
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.sapUiTableSelModeMultiToggle.sapUiTableRowSelectors
  .sapUiTableRowSelectable.sapUiTableRowSel
  .sapUiTableRowSelectionCell::after {
  content: '\e05b';
  border-color: var(--sapContent_FocusColor);
}

:global(
  .sapUiSizeCozy
    .sapUiTableSelModeMultiToggle.sapUiTableRowSelectors
    .sapUiTableRowSelectable
    .sapUiTableRowSelectionCell::after
) {
  width: 1.375rem;
  height: 1.375rem;
  font-size: 1rem;
}

.sapUiTableRowSelectionCell:focus-visible,
.ui5-grid-table-select-all:focus-visible {
  outline: var(--sapContent_FocusWidth, 0.125rem) solid var(--sapContent_FocusColor, #0057d2);
  outline-offset: -0.125rem;
}

:global(
  .sapUiTableEmpty.sapUiTableCHdr:not(.sapUiTableRowHighlights):not(.ui5-grid-table-explicit-row-mode):not(.sapUiRtl)
    .sapUiTableCnt::after
) {
  top: calc(var(--ui5-vue-table-header-area-height) - 1px);
  z-index: 11;
}

.sapUiTableEmpty .sapUiTableCtrlEmpty {
  top: var(--ui5-vue-table-header-area-height);
  height: calc(
    var(--ui5-vue-table-viewport-height) - var(--ui5-vue-table-header-area-height) -
      var(--ui5-vue-table-horizontal-scrollbar-height) - 1px
  );
}

.sapUiTableTr[data-drop-position='On'] > .sapUiTableDataCell {
  background: var(--sapGroup_ContentBackground);
  box-shadow: inset 0 0 0 0.125rem var(--sapContent_DragAndDropActiveColor);
}

.sapUiTableTr[data-drop-position='Before'] > .sapUiTableDataCell {
  box-shadow: inset 0 0.125rem 0 var(--sapContent_DragAndDropActiveColor);
}

.sapUiTableTr[data-drop-position='After'] > .sapUiTableDataCell {
  box-shadow: inset 0 -0.125rem 0 var(--sapContent_DragAndDropActiveColor);
}
.ui5-grid-table-tree-cell {
  display: flex;
  align-items: center;
  min-width: 0;
  height: 100%;
}
.ui5-grid-table-tree-toggle {
  display: inline-grid;
  place-items: center;
  flex: 0 0 1.5rem;
  background: transparent;
  border: 0;
  color: var(--sapContent_IconColor);
  padding: 0;
}
button.ui5-grid-table-tree-toggle {
  cursor: pointer;
}
</style>
