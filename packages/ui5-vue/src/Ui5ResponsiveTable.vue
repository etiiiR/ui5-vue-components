<script setup lang="ts">
import type { ODataContext, ODataListBinding } from '@ui5-vue/odata/model'
import type { CSSProperties, PropType, VNode } from 'vue'
import type { Ui5ColumnImportance, Ui5ColumnPublicApi } from './ui5Column'
import type { Ui5ResponsiveTableCellSlotContext, Ui5ResponsiveTableColumn, Ui5ResponsiveTableColumnSource, Ui5ResponsiveTableEvent, Ui5ResponsiveTableHeaderLevel, Ui5ResponsiveTableHeaderMenu, Ui5ResponsiveTablePublicApi, Ui5ResponsiveTableRow, Ui5ResponsiveTableSeparators } from './ui5ResponsiveTable'
import type { Ui5TableClipboardPlugins } from './ui5TableClipboard'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { cloneVNode, computed, defineComponent, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { getUi5ColumnBaseFontSize, getUi5ColumnMinScreenWidth, getUi5TableContextualWidth } from './ui5ColumnResponsive'
import { isUi5CssSize } from './ui5CssSize'
import { useUi5GridTableMessages } from './ui5GridTableMessages'
import Ui5ListBase from './Ui5ListBase.vue'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { resolveUi5ResponsiveTableColumn, ui5ResponsiveTableGroupHeaderContextKey } from './ui5ResponsiveTable'
import { getUi5ResponsiveTableRoleDescription } from './ui5ResponsiveTableMessages'
import { ui5ResponsiveTableMetadata } from './ui5ResponsiveTableMetadata'
import { createUi5ClipboardRowIdentity, useUi5TableClipboard } from './useUi5TableClipboard'

type TableBackgroundDesign = 'Solid' | 'Translucent' | 'Transparent'
type PopinLayout = 'Block' | 'GridLarge' | 'GridSmall'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  rows?: Ui5ResponsiveTableRow[]
  bindingContexts?: readonly ODataContext[]
  binding?: ODataListBinding
  growingThreshold?: number
  columns?: Ui5ResponsiveTableColumnSource[]
  inset?: boolean
  width?: string
  headerText?: string | null
  footerText?: string | null
  showNoData?: boolean
  noDataText?: string | null
  showSeparators?: Ui5ResponsiveTableSeparators
  headerLevel?: Ui5ResponsiveTableHeaderLevel
  rowKey?: string
  /** Type of every row: `Navigation` or `Active` make the whole row clickable and fire `itemPress`. */
  rowType?: 'Active' | 'Navigation'
  /** Keep every column header on one line, shortened with an ellipsis; the full text is the tooltip. */
  truncateColumnHeaders?: boolean
  contextualWidth?: string | number
  ariaLabelledBy?: string[]
  hiddenInPopin?: Ui5ColumnImportance[]
  fixedLayout?: boolean | 'Strict'
  popinLayout?: PopinLayout
  backgroundDesign?: TableBackgroundDesign
  alternateRowColors?: boolean
  showOverlay?: boolean
  autoPopinMode?: boolean
  clipboardPlugins?: Ui5TableClipboardPlugins
}>(), {
  columns: () => [],
  growingThreshold: 20,
  inset: false,
  width: '100%',
  headerText: null,
  footerText: null,
  showNoData: true,
  noDataText: null,
  showSeparators: 'All',
  headerLevel: 'Auto',
  rowKey: 'id',
  contextualWidth: 'Inherit',
  ariaLabelledBy: () => [],
  hiddenInPopin: () => [],
  fixedLayout: true,
  popinLayout: 'Block',
  backgroundDesign: 'Translucent',
  alternateRowColors: false,
  showOverlay: false,
  autoPopinMode: false,
})
const emit = defineEmits<{
  'popinChanged': [event: { hasPopin: boolean, visibleInPopin: Ui5ResponsiveTableColumn[], hiddenInPopin: Ui5ResponsiveTableColumn[] }]
  'update:inset': [value: boolean]
  'update:width': [value: string]
  'update:headerText': [value: string]
  'update:footerText': [value: string]
  'update:showNoData': [value: boolean]
  'update:noDataText': [value: string]
  'update:showSeparators': [value: Ui5ResponsiveTableSeparators]
  'update:headerLevel': [value: Ui5ResponsiveTableHeaderLevel]
  'update:showOverlay': [value: boolean]
  'update:contextualWidth': [value: string | number]
  'update:autoPopinMode': [value: boolean]
  'update:columns': [value: Ui5ResponsiveTableColumnSource[]]
  'update:hiddenInPopin': [value: Ui5ColumnImportance[]]
  'update:fixedLayout': [value: boolean | 'Strict']
  'update:popinLayout': [value: PopinLayout]
  'update:backgroundDesign': [value: TableBackgroundDesign]
  'update:alternateRowColors': [value: boolean]
  'paste': [event: Ui5ResponsiveTableEvent]
  'selectionChange': [event: Ui5ResponsiveTableEvent]
  'select': [event: Ui5ResponsiveTableEvent]
  'delete': [event: Ui5ResponsiveTableEvent]
  'swipe': [event: Ui5ResponsiveTableEvent]
  'growingStarted': [event: Ui5ResponsiveTableEvent]
  'growingFinished': [event: Ui5ResponsiveTableEvent]
  'updateStarted': [event: Ui5ResponsiveTableEvent]
  'updateFinished': [event: Ui5ResponsiveTableEvent]
  'itemPress': [event: Ui5ResponsiveTableEvent]
  'beforeOpenContextMenu': [event: Ui5ResponsiveTableEvent]
  'itemActionPress': [event: Ui5ResponsiveTableEvent]
}>()
const slots = defineSlots<{
  headerToolbar?: () => VNode[]
  infoToolbar?: () => VNode[]
  columnHeader?: (scope: { column: Ui5ResponsiveTableColumn }) => VNode[]
  cell?: (scope: Ui5ResponsiveTableCellSlotContext) => VNode[]
  columnFooter?: (scope: { column: Ui5ResponsiveTableColumn, footer: unknown, value: string | undefined }) => VNode[]
  groupHeader?: (scope: { row: Ui5ResponsiveTableRow, index: number }) => VNode[]
  noData?: () => VNode[]
}>()
const Ui5VNodeContent = defineComponent({
  props: { nodes: { type: Array as PropType<VNode[]>, required: true } },
  setup: props => () => props.nodes,
})
const localeLanguage = useUi5LocaleLanguage()
const gridTableMessages = useUi5GridTableMessages()
const tableInstanceId = getCurrentInstance()?.uid ?? 0
const requiredColumnDescriptionId = `ui5-responsive-table-${tableInstanceId}-required-column`
const columnFocusAnnouncementId = `ui5-responsive-table-${tableInstanceId}-column-focus`
const overlayInvalidTextId = `ui5-responsive-table-${tableInstanceId}-overlay-invalid`
const overlayId = `ui5-responsive-table-${tableInstanceId}-overlay`
const columnFocusAnnouncement = ref('')
const showOverlay = ref(props.showOverlay)
const inset = ref(props.inset)
const width = ref(props.width)
const headerText = ref(props.headerText ?? '')
const footerText = ref(props.footerText ?? '')
const showNoData = ref(props.showNoData)
const noDataText = ref(props.noDataText ?? '')
const showSeparators = ref(props.showSeparators)
const headerLevel = ref(props.headerLevel)
const contextualWidth = ref(props.contextualWidth)
const autoPopinMode = ref(props.autoPopinMode)
const viewportWidth = ref(typeof window === 'undefined' ? 1280 : window.innerWidth)
const listBase = ref<InstanceType<typeof Ui5ListBase> | null>(null)

// sap.m.Table properties: imperative setters override the prop until the parent passes a new value.
const columns = ref<Ui5ResponsiveTableColumnSource[]>([...props.columns])
const hiddenInPopin = ref<Ui5ColumnImportance[]>([...props.hiddenInPopin])
const fixedLayout = ref<boolean | 'Strict'>(props.fixedLayout)
const popinLayout = ref<PopinLayout>(props.popinLayout)
const backgroundDesign = ref<TableBackgroundDesign>(props.backgroundDesign)
const alternateRowColors = ref(props.alternateRowColors)
watch(() => props.columns, value => columns.value = [...value])
watch(() => props.hiddenInPopin, value => hiddenInPopin.value = [...value])
watch(() => props.fixedLayout, value => fixedLayout.value = value)
watch(() => props.popinLayout, value => popinLayout.value = value)
watch(() => props.backgroundDesign, value => backgroundDesign.value = value)
watch(() => props.alternateRowColors, value => alternateRowColors.value = value)

// Rows become ListBase items so selection, growing, keyboard and item events come from sap.m.ListBase. The data-driven
// `rows` stand in for the bound items aggregation, so growing pages them (growingUnbound) like a model binding in SAPUI5.
interface ResponsiveTableItem { id: string, __rowIndex: number, [key: string]: unknown }
const tableItems = computed<ResponsiveTableItem[]>(() => genericRows.value.map((row, index) => ({ ...(props.rowType ? { type: props.rowType } : {}), ...row, id: genericRowId(row, index), __rowIndex: index })))
function rowIndexOf(item: unknown) {
  return (item as ResponsiveTableItem).__rowIndex
}
function rowOf(item: unknown): Ui5ResponsiveTableRow {
  return genericRows.value[rowIndexOf(item)] ?? {}
}
const selectionColumnCount = computed(() => {
  const mode = (listBase.value?.getMode?.() ?? 'None') as string
  return mode === 'None' ? 0 : 1
})
/** ColumnListItemRenderer.openStartGridCell numbers aria-colindex in render order: a left selection cell comes first, a right one after the cells. */
const tableMode = computed(() => (listBase.value?.getMode?.() ?? 'None') as string)
const leftModeCellCount = computed(() => tableMode.value === 'MultiSelect' || tableMode.value === 'SingleSelectLeft' ? 1 : 0)
const rightModeCellCount = computed(() => tableMode.value === 'SingleSelect' || tableMode.value === 'Delete' ? 1 : 0)
const genericTableRoot = computed(() => (listBase.value?.getDomRef() as HTMLElement | null | undefined) ?? null)
const genericContainerWidth = ref(0)
const attachedColumns = new Set<Ui5ColumnPublicApi>()
let tableResizeObserver: ResizeObserver | undefined

const rowBinding = computed(() => props.rows === undefined && props.bindingContexts === undefined ? props.binding : undefined)
const rowContexts = computed(() => props.bindingContexts ?? rowBinding.value?.getAllCurrentContexts())
const growingSource = computed(() => {
  const binding = rowBinding.value
  return binding && {
    total: binding.getLength(),
    load: (start: number, length: number) => binding.requestContexts(start, length),
  }
})
watch(rowBinding, (binding) => {
  if (binding)
    void binding.requestContexts(0, props.growingThreshold).catch(() => undefined)
}, { immediate: true })
const genericRows = computed<Ui5ResponsiveTableRow[]>(() => props.rows ?? rowContexts.value?.map(context => context.getObject() as Ui5ResponsiveTableRow) ?? [])
function bindingContextAt(index: number) {
  return props.rows === undefined ? rowContexts.value?.[index] : undefined
}
function cellValue(row: Ui5ResponsiveTableRow, index: number, column: Ui5ResponsiveTableColumn) {
  if (!column.path)
    return row[column.key]
  const context = bindingContextAt(index)
  if (context)
    return context.getProperty(column.path)
  return column.path.split('/').reduce<unknown>((value, segment) =>
    value && typeof value === 'object' && Object.hasOwn(value, segment)
      ? (value as Record<string, unknown>)[segment]
      : undefined, row)
}
const genericColumns = computed(() => columns.value.map(resolveUi5ResponsiveTableColumn))
const autoPopinColumns = computed(() => {
  const visibleColumns = genericColumns.value.filter(column => column.visible !== false)
  if (!autoPopinMode.value || visibleColumns.length === 0)
    return genericColumns.value

  const priorityColumns = new Map<Ui5ColumnImportance, typeof visibleColumns>([
    ['High', []],
    ['Medium', []],
    ['Low', []],
  ])
  for (const column of visibleColumns) {
    const importance = column.importance === 'None' || !column.importance ? 'Medium' : column.importance
    priorityColumns.get(importance)?.push(column)
  }

  const orderedGroups = [...priorityColumns.values()]
  const mostImportantColumn = orderedGroups.find(group => group.length > 0)?.[0]
  if (!mostImportantColumn)
    return genericColumns.value

  let accumulatedWidth = 1.25 // Matches sap.m.Table's Mode.None initial gap calculation.
  const baseFontSize = getUi5ColumnBaseFontSize()
  const effectiveLayout = new Map<Ui5ResponsiveTableColumnSource, { minScreenWidth: string, demandPopin: boolean }>()
  for (const group of orderedGroups) {
    for (const column of group) {
      const width = column.width ?? ''
      const unit = width.replace(/[^a-z]/gi, '')
      const widthValue = Number.parseFloat(width)
      if (unit === 'px')
        accumulatedWidth += widthValue / baseFontSize
      else if (unit === 'em' || unit === 'rem')
        accumulatedWidth += widthValue
      else
        accumulatedWidth += column.autoPopinWidth ?? 8
      effectiveLayout.set(columns.value[genericColumns.value.indexOf(column)]!, {
        minScreenWidth: column === mostImportantColumn ? '' : `${accumulatedWidth.toFixed(2)}rem`,
        demandPopin: column !== mostImportantColumn,
      })
    }
  }

  return genericColumns.value.map((column, index) => {
    const autoLayout = effectiveLayout.get(columns.value[index]!)
    return autoLayout ? { ...column, ...autoLayout } : column
  })
})
const genericViewportWidth = computed(() => {
  const resolvedWidth = getUi5TableContextualWidth(contextualWidth.value)
  if (typeof resolvedWidth === 'number')
    return resolvedWidth
  if (resolvedWidth === 'auto')
    return genericContainerWidth.value || viewportWidth.value
  if (resolvedWidth === 'inherit')
    return viewportWidth.value
  return 0
})
const tableApi = {
  isA: (name: string) => name === 'sap.m.Table' || name === 'sap.m.ListBase',
  getId: () => genericTableRoot.value?.id ?? '',
  _getMediaContainerWidth: () => genericViewportWidth.value,
  indexOfColumn: (column: unknown) => {
    const id = (column as { getId?: () => string } | null)?.getId?.()
    return columns.value.findIndex((source) => {
      if (!('column' in source))
        return false
      return source.column === column || (id !== undefined && source.column.getId() === id)
    })
  },
  getHiddenInPopin: () => hiddenInPopin.value,
  updateInvisibleText: (text: string, target?: Element) => {
    columnFocusAnnouncement.value = text.trim()
    if (typeof document === 'undefined')
      return
    const focusedElement = target ?? document.activeElement
    if (!focusedElement)
      return
    const labelledBy = new Set(focusedElement.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? [])
    labelledBy.add(columnFocusAnnouncementId)
    focusedElement.setAttribute('aria-labelledby', [...labelledBy].join(' '))
  },
  removeInvisibleTextAssociation: (element: Element | null) => {
    if (typeof document !== 'undefined') {
      const target = element ?? document.activeElement
      if (!target)
        return
      const labelledBy = (target.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(id => id && id !== columnFocusAnnouncementId)
      if (labelledBy.length)
        target.setAttribute('aria-labelledby', labelledBy.join(' '))
      else
        target.removeAttribute('aria-labelledby')
    }
    columnFocusAnnouncement.value = ''
  },
}

function syncColumnParents() {
  const nextColumns = new Set(false
    ? []
    : columns.value.filter((source): source is Ui5ResponsiveTableColumnSource & { column: Ui5ColumnPublicApi } => 'column' in source).map(source => source.column))
  for (const column of attachedColumns) {
    if (!nextColumns.has(column) && column.getParent() === tableApi)
      column.setParent(null)
  }
  for (const column of nextColumns) {
    if (column.getParent() !== tableApi)
      column.setParent(tableApi)
  }
  attachedColumns.clear()
  nextColumns.forEach(column => attachedColumns.add(column))
}

watch(() => false
  ? []
  : columns.value.flatMap(source => 'column' in source ? [source.column] : []), syncColumnParents, { immediate: true })

function screenWidth(value: string | null | undefined): number {
  return getUi5ColumnMinScreenWidth(value)
}
function calculatedMinScreenWidth(column: ReturnType<typeof resolveUi5ResponsiveTableColumn>): number {
  return column.columnApi?.getCalculatedMinScreenWidth() ?? screenWidth(column.minScreenWidth)
}
const genericColumnLayout = computed(() => {
  const available = autoPopinColumns.value.filter(column => column.visible !== false)
  const shown = available.filter(column => genericViewportWidth.value >= screenWidth(column.minScreenWidth))
  let forcedColumn: typeof available[number] | undefined
  if (shown.length === 0) {
    forcedColumn = available.reduce<typeof available[number] | undefined>((selected, column) => {
      if (!selected || calculatedMinScreenWidth(column) < calculatedMinScreenWidth(selected))
        return column
      return selected
    }, undefined)
  }
  const visible = [...shown]
  if (visible.length === 0 && forcedColumn)
    visible.push(forcedColumn)
  const visibleSet = new Set(visible)
  const hiddenImportances = new Set(hiddenInPopin.value)
  const popin = available.filter(column => !visibleSet.has(column) && column.demandPopin && !hiddenImportances.has(column.importance ?? 'None'))
  const hidden = available.filter(column => !visibleSet.has(column) && (!column.demandPopin || hiddenImportances.has(column.importance ?? 'None')))
  return { visible, popin, hidden }
})
const hasStrictDummyColumn = computed(() => {
  const columns = genericColumnLayout.value.visible
  return fixedLayout.value === 'Strict'
    && columns.length > 0
    && columns.every(column => Boolean(column.width?.trim()) && (column.width ?? '').trim().toLowerCase() !== 'auto')
})
watch(() => {
  const { popin, hidden } = genericColumnLayout.value
  return JSON.stringify({ popin: popin.map(column => column.key), hidden: hidden.map(column => column.key) })
}, (nextLayout, previousLayout) => {
  if (nextLayout === previousLayout)
    return
  firePopinLayout()
}, { flush: 'post' })
function firePopinLayout() {
  const { popin, hidden } = genericColumnLayout.value
  const parameters = { hasPopin: popin.length > 0, visibleInPopin: popin, hiddenInPopin: hidden }
  emit('popinChanged', parameters)
  notifyTableListeners('popinChanged', makeTableEvent('popinChanged', parameters))
}
// The first layout counts as a change when it already moves or hides columns.
onMounted(() => {
  const { popin, hidden } = genericColumnLayout.value
  if (popin.length || hidden.length)
    firePopinLayout()
})
provide(ui5ResponsiveTableGroupHeaderContextKey, {
  table: tableApi,
  getGroupHeaderColSpan: () => Math.max(genericColumnLayout.value.visible.length, 1),
})
const hasGenericFooter = computed(() => genericColumnLayout.value.visible.some(column => column.footer != null))
const genericGroupHeaders = computed(() => {
  let precedingHeaderCount = 0
  return genericRows.value.map((row, rowIndex) => {
    let visibleHeaderCount = 0
    const indexedNodes = (slots.groupHeader?.({ row, index: rowIndex }) ?? []).map((node) => {
      if (node.props?.visible === false)
        return cloneVNode(node)
      const indexedNode = cloneVNode(node, {
        'aria-rowindex': rowIndex + precedingHeaderCount + visibleHeaderCount + 2,
      })
      visibleHeaderCount++
      return indexedNode
    })
    precedingHeaderCount += visibleHeaderCount
    return indexedNodes
  })
})
const genericDuplicateCells = computed(() => {
  const duplicates = new Set<string>()
  const columns = genericColumnLayout.value.visible
  const hasPopin = genericColumnLayout.value.popin.length > 0

  for (const column of columns) {
    const columnApi = column.columnApi
    columnApi?.clearLastValue()
    if (hasPopin || !column.mergeDuplicates)
      continue

    let previousValue: unknown = Number.NaN
    const [methodName, methodParameter] = (column.mergeFunctionName || 'getText').split('#')
    for (const [rowIndex, row] of genericRows.value.entries()) {
      if (genericGroupHeaders.value[rowIndex]?.some(header => header.props?.visible !== false)) {
        previousValue = Number.NaN
        columnApi?.clearLastValue()
      }
      const cell = cellValue(row, rowIndex, column)
      const cellObject = cell as Record<string, unknown> | null
      const getter = cellObject && typeof cellObject[methodName!] === 'function'
        ? cellObject[methodName!] as (parameter?: string) => unknown
        : null
      const hasValue = Boolean(getter) || (methodName === 'getText' && (cell == null || typeof cell !== 'object'))
      const value = getter
        ? getter.call(cell, methodParameter)
        : hasValue
          ? String(cell ?? '')
          : undefined

      if (hasValue) {
        if (value === previousValue)
          duplicates.add(`${rowIndex}:${column.key}`)
        previousValue = value
        columnApi?.setLastValue(value)
      }
    }
  }
  return duplicates
})
function isGenericDuplicateCell(rowIndex: number, column: ReturnType<typeof resolveUi5ResponsiveTableColumn>) {
  return genericDuplicateCells.value.has(`${rowIndex}:${column.key}`)
}
const visibleGroupHeaderCounts = computed(() => genericGroupHeaders.value.map(headers => headers.filter(node => node.props?.visible !== false).length))
const genericGroupHeaderTotal = computed(() => visibleGroupHeaderCounts.value.reduce((count, headers) => count + headers, 0))
/** Data rows are numbered after the header row and every visible group header that precedes them. */
function tableAriaRowIndex(index: number) {
  return index + 2 + visibleGroupHeaderCounts.value.slice(0, index + 1).reduce((count, headers) => count + headers, 0)
}
const hasRequiredGenericColumn = computed(() => genericColumnLayout.value.visible.some(column => column.headerRequired))
function overlayLabelledBy(): string {
  const root = genericTableRoot.value
  const titleId = root?.querySelector<HTMLElement>('.sapMListHdr .sapMTitle[id], .sapMListHdr[role="heading"]')?.id
  const externalLabelIds = root?.getAttribute('aria-labelledby')
  return [titleId, externalLabelIds, overlayInvalidTextId].filter(Boolean).join(' ')
}
let overlayWasFocused = false
watch(() => props.showOverlay, value => showOverlay.value = value)
watch(() => props.inset, value => inset.value = value)
watch(() => props.width, value => width.value = value)
watch(() => props.headerText, value => headerText.value = value ?? '')
watch(() => props.footerText, value => footerText.value = value ?? '')
watch(() => props.showNoData, value => showNoData.value = value)
watch(() => props.noDataText, value => noDataText.value = value ?? '')
watch(() => props.showSeparators, value => showSeparators.value = value)
watch(() => props.headerLevel, value => headerLevel.value = value)
watch(() => props.contextualWidth, value => contextualWidth.value = value)
watch(() => props.autoPopinMode, value => autoPopinMode.value = value)
watch(showOverlay, (show) => {
  if (!show)
    overlayWasFocused = document.activeElement?.id === overlayId
}, { flush: 'sync' })
watch(showOverlay, (show) => {
  const root = genericTableRoot.value
  if (!root)
    return

  if (show && root.contains(document.activeElement)) {
    root.querySelector<HTMLElement>('.sapMTableOverlay')?.focus()
  }
  else if (!show && overlayWasFocused) {
    root.querySelector<HTMLElement>('.sapMListTbl')?.focus()
    overlayWasFocused = false
  }
}, { flush: 'post' })

const responsiveTableApi = {} as Ui5ResponsiveTablePublicApi
responsiveTableApi.getInset = () => inset.value
responsiveTableApi.setInset = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError('inset must be a boolean.')
  if (inset.value === value)
    return api
  inset.value = value
  emit('update:inset', value)
  return api
}
responsiveTableApi.getWidth = () => width.value
responsiveTableApi.setWidth = (value: string): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'string' || !isUi5CssSize(value))
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.CSSSize for property "width" of sap.m.Table#${tableInstanceId}`)
  if (width.value === value)
    return api
  width.value = value
  emit('update:width', value)
  return api
}
responsiveTableApi.getHeaderText = () => headerText.value
responsiveTableApi.setHeaderText = (value: string | null): Ui5ResponsiveTablePublicApi => {
  const nextValue = value ?? ''
  if (headerText.value === nextValue)
    return api
  headerText.value = nextValue
  emit('update:headerText', nextValue)
  return api
}
responsiveTableApi.getFooterText = () => footerText.value
responsiveTableApi.setFooterText = (value: string | null): Ui5ResponsiveTablePublicApi => {
  const nextValue = value ?? ''
  if (footerText.value === nextValue)
    return api
  footerText.value = nextValue
  emit('update:footerText', nextValue)
  return api
}
responsiveTableApi.getShowNoData = () => showNoData.value
responsiveTableApi.setShowNoData = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError('showNoData must be a boolean.')
  if (showNoData.value === value)
    return api
  showNoData.value = value
  emit('update:showNoData', value)
  return api
}
responsiveTableApi.getNoDataText = () => {
  if (noDataText.value)
    return noDataText.value
  return getUi5SapMMessage(localeLanguage.value, 'LIST_NO_DATA')
}
responsiveTableApi.setNoDataText = (value: string | null): Ui5ResponsiveTablePublicApi => {
  const nextValue = value ?? ''
  if (noDataText.value === nextValue)
    return api
  noDataText.value = nextValue
  emit('update:noDataText', nextValue)
  return api
}
responsiveTableApi.getShowSeparators = () => showSeparators.value
responsiveTableApi.setShowSeparators = (value: Ui5ResponsiveTableSeparators): Ui5ResponsiveTablePublicApi => {
  const supported: Ui5ResponsiveTableSeparators[] = ['All', 'Inner', 'None', 'Between']
  if (!supported.includes(value))
    throw new TypeError(`Invalid sap.m.ListSeparators: ${value}`)
  if (showSeparators.value === value)
    return api
  showSeparators.value = value
  emit('update:showSeparators', value)
  return api
}
responsiveTableApi.getHeaderLevel = () => headerLevel.value
responsiveTableApi.setHeaderLevel = (value: Ui5ResponsiveTableHeaderLevel): Ui5ResponsiveTablePublicApi => {
  const supported: Ui5ResponsiveTableHeaderLevel[] = ['Auto', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']
  if (!supported.includes(value))
    throw new TypeError(`Invalid sap.ui.core.TitleLevel: ${value}`)
  if (headerLevel.value === value)
    return api
  headerLevel.value = value
  emit('update:headerLevel', value)
  return api
}
responsiveTableApi.getAutoPopinMode = () => autoPopinMode.value
responsiveTableApi.setAutoPopinMode = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "autoPopinMode" must be a boolean.')
  if (autoPopinMode.value === value)
    return api
  autoPopinMode.value = value
  emit('update:autoPopinMode', value)
  return api
}
responsiveTableApi.getContextualWidth = () => contextualWidth.value
responsiveTableApi.setContextualWidth = (value: string | number): Ui5ResponsiveTablePublicApi => {
  if (String(value) === String(contextualWidth.value) || (typeof value === 'string' && !value))
    return api
  if (typeof value === 'number' && (!Number.isFinite(value) || value < 0))
    return api
  try {
    getUi5TableContextualWidth(value)
  }
  catch {
    return api
  }
  contextualWidth.value = value
  emit('update:contextualWidth', value)
  return api
}
responsiveTableApi.getShowOverlay = () => showOverlay.value
responsiveTableApi.setShowOverlay = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError(`Property "showOverlay" must be a boolean.`)
  if (showOverlay.value === value)
    return api
  showOverlay.value = value
  emit('update:showOverlay', value)
  return api
}

type ForwardedEventName = 'selectionChange' | 'select' | 'delete' | 'swipe' | 'growingStarted' | 'growingFinished' | 'updateStarted' | 'updateFinished' | 'itemPress' | 'beforeOpenContextMenu' | 'itemActionPress'
const forwardedEventNames: readonly ForwardedEventName[] = ['selectionChange', 'select', 'delete', 'swipe', 'growingStarted', 'growingFinished', 'updateStarted', 'updateFinished', 'itemPress', 'beforeOpenContextMenu', 'itemActionPress']
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void
function makeTableEvent(type: string, parameters: Record<string, unknown>, base?: { preventDefault?: () => void, isDefaultPrevented?: () => boolean }): Ui5ResponsiveTableEvent {
  let prevented = false
  return {
    type,
    target: api,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    preventDefault: () => {
      prevented = true
      base?.preventDefault?.()
    },
    isDefaultPrevented: () => prevented || Boolean(base?.isDefaultPrevented?.()),
  }
}
/** ListBase events are re-fired with the table as source, like sap.m.Table inheriting them from ListBase. */
const listBaseListeners = Object.fromEntries(forwardedEventNames.map(name => [name, (event: { parameters?: Record<string, unknown>, preventDefault?: () => void, isDefaultPrevented?: () => boolean }) => {
  emitDynamic(name, makeTableEvent(name, event?.parameters ?? {}, event))
}]))
/** sap.m.Table#paste: fired with the clipboard text split into rows and tab-separated cells. */
function onPaste(event: ClipboardEvent) {
  if (event.defaultPrevented)
    return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, [contenteditable="true"]'))
    return
  const text = event.clipboardData?.getData('text') ?? ''
  const data = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').map(line => line.split('\t'))
  const tableEvent = makeTableEvent('paste', { data })
  emit('paste', tableEvent)
  notifyTableListeners('paste', tableEvent)
  if (tableEvent.isDefaultPrevented())
    event.preventDefault()
}

// attach*/detach* for sap.m.Table's own events (ListBase events are attached on ListBase itself).
type TableListener = (this: unknown, event: Ui5ResponsiveTableEvent, data?: unknown) => void
const tableListeners: Record<'paste' | 'popinChanged', Array<{ handler: TableListener, listener?: unknown, data?: unknown }>> = { paste: [], popinChanged: [] }
function attachTableListener(name: 'paste' | 'popinChanged', args: unknown[]) {
  const [first, second, third] = args
  const entry = typeof first === 'function'
    ? { handler: first as TableListener, listener: second }
    : { handler: second as TableListener, listener: third, data: first }
  if (typeof entry.handler === 'function')
    tableListeners[name].push(entry)
  return api
}
function detachTableListener(name: 'paste' | 'popinChanged', handler: TableListener, listener?: unknown) {
  tableListeners[name] = tableListeners[name].filter(entry => entry.handler !== handler || entry.listener !== listener)
  return api
}
function notifyTableListeners(name: 'paste' | 'popinChanged', event: Ui5ResponsiveTableEvent) {
  for (const entry of [...tableListeners[name]])
    entry.handler.call(entry.listener ?? api, event, entry.data)
}
function setTableProperty<T>(state: { value: T }, value: T, event: string) {
  if (Object.is(state.value, value))
    return api
  state.value = value
  emitDynamic(`update:${event}`, value)
  return api
}
function indexOfColumnSource(column: Ui5ResponsiveTableColumnSource | number | string) {
  if (typeof column === 'number')
    return column
  return columns.value.findIndex(entry => entry === column || ('key' in entry && entry.key === (typeof column === 'string' ? column : column.key)))
}
function setColumns(next: Ui5ResponsiveTableColumnSource[]) {
  columns.value = next
  emit('update:columns', [...next])
  return api
}
const tableOwnApi: Record<string, unknown> = {
  getSelectedBindingContexts: () => (listBase.value?.getSelectedItems() ?? []).flatMap((item) => {
    const index = '__rowIndex' in item ? item.__rowIndex : undefined
    const context = typeof index === 'number' && 'id' in item && tableItems.value[index]?.id === item.id ? bindingContextAt(index) : undefined
    return context ? [context] : []
  }),
  getMetadata: () => ui5ResponsiveTableMetadata,
  isA: (name: string | string[]) => ui5ResponsiveTableMetadata.isA(name),
  getColumns: () => [...columns.value],
  indexOfColumn: (column: Ui5ResponsiveTableColumnSource | string) => indexOfColumnSource(column),
  addColumn: (column: Ui5ResponsiveTableColumnSource) => setColumns([...columns.value.filter(entry => entry !== column), column]),
  insertColumn: (column: Ui5ResponsiveTableColumnSource, index: number) => {
    const next = columns.value.filter(entry => entry !== column)
    next.splice(Number.isFinite(index) ? Math.max(0, Math.min(next.length, Math.trunc(index))) : next.length, 0, column)
    return setColumns(next)
  },
  removeColumn: (column: Ui5ResponsiveTableColumnSource | number | string) => {
    const index = indexOfColumnSource(column)
    if (index < 0 || index >= columns.value.length)
      return null
    const removed = columns.value[index] ?? null
    setColumns(columns.value.filter((_entry, position) => position !== index))
    return removed
  },
  removeAllColumns: () => {
    const removed = [...columns.value]
    setColumns([])
    return removed
  },
  destroyColumns: () => {
    setColumns([])
    return api
  },
  getHiddenInPopin: () => [...hiddenInPopin.value],
  setHiddenInPopin: (value: Ui5ColumnImportance[] | null) => setTableProperty(hiddenInPopin, [...(value ?? [])], 'hiddenInPopin'),
  getFixedLayout: () => fixedLayout.value,
  setFixedLayout: (value: boolean | 'Strict' | 'true' | 'false') => setTableProperty(fixedLayout, value === 'Strict' ? 'Strict' : value !== false && value !== 'false', 'fixedLayout'),
  getPopinLayout: () => popinLayout.value,
  setPopinLayout: (value: PopinLayout) => setTableProperty(popinLayout, value, 'popinLayout'),
  getBackgroundDesign: () => backgroundDesign.value,
  setBackgroundDesign: (value: TableBackgroundDesign) => setTableProperty(backgroundDesign, value, 'backgroundDesign'),
  getAlternateRowColors: () => alternateRowColors.value,
  setAlternateRowColors: (value: boolean) => setTableProperty(alternateRowColors, Boolean(value), 'alternateRowColors'),
  /** Preventable like SAPUI5: returns false when a listener called preventDefault(). */
  firePaste: (parameters: { data?: string[][] } = {}) => {
    const tableEvent = makeTableEvent('paste', { data: parameters.data ?? [] })
    emit('paste', tableEvent)
    notifyTableListeners('paste', tableEvent)
    return !tableEvent.isDefaultPrevented()
  },
  firePopinChanged: (parameters: { hasPopin?: boolean, visibleInPopin?: unknown[], hiddenInPopin?: unknown[] } = {}) => {
    const tableEvent = makeTableEvent('popinChanged', { hasPopin: Boolean(parameters.hasPopin), visibleInPopin: parameters.visibleInPopin ?? [], hiddenInPopin: parameters.hiddenInPopin ?? [] })
    emitDynamic('popinChanged', tableEvent.parameters)
    notifyTableListeners('popinChanged', tableEvent)
    return api
  },
  attachPaste: (...args: unknown[]) => attachTableListener('paste', args),
  detachPaste: (handler: TableListener, listener?: unknown) => detachTableListener('paste', handler, listener),
  attachPopinChanged: (...args: unknown[]) => attachTableListener('popinChanged', args),
  detachPopinChanged: (handler: TableListener, listener?: unknown) => detachTableListener('popinChanged', handler, listener),
  focus: (focusInfo?: FocusOptions) => genericTableRoot.value?.querySelector<HTMLElement>('.sapMListTbl')?.focus(focusInfo),
}
const ownApi = { ...(responsiveTableApi as unknown as Record<string, unknown>), ...tableOwnApi }
/** sap.m.Table API: Table members here, everything inherited from sap.m.ListBase forwarded to it. */
const api = new Proxy({} as Ui5ResponsiveTablePublicApi, {
  get(_target, property) {
    if (typeof property === 'string' && property in ownApi)
      return ownApi[property]
    const base = listBase.value as unknown as Record<PropertyKey, unknown> | null
    const member = base?.[property]
    if (typeof member !== 'function')
      return member
    return (...args: unknown[]) => {
      const result = (member as (...values: unknown[]) => unknown).apply(base, args)
      return result === base ? api : result
    }
  },
  // Like Ui5List: report every string key so Vue's expose proxy (and test utils) resolve through `get`.
  // `$`/`__` keys ($el, $props, __v_*) must resolve to this component's own instance, not ListBase's.
  has(_target, property) {
    return typeof property === 'string' && !property.startsWith('$') && !property.startsWith('__')
  },
  getOwnPropertyDescriptor(_target, property) {
    return typeof property === 'string' && !property.startsWith('$') && !property.startsWith('__') ? { configurable: true, enumerable: true } : undefined
  },
})
defineExpose(api)

function openColumnHeaderMenu(column: ReturnType<typeof resolveUi5ResponsiveTableColumn>, event: Event) {
  const menu = column.headerMenu
  if (typeof menu?.openBy !== 'function')
    return false
  const anchor = column.headerMenuAnchor ?? (event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined)
  if (!anchor)
    return false
  menu.openBy(anchor)
  return true
}

function onColumnHeaderContextMenu(column: ReturnType<typeof resolveUi5ResponsiveTableColumn>, event: Event) {
  if (openColumnHeaderMenu(column, event))
    event.preventDefault()
}

function onColumnHeaderFocusIn(column: ReturnType<typeof resolveUi5ResponsiveTableColumn>, event: FocusEvent) {
  if (event.target === event.currentTarget)
    column.columnApi?.onfocusin()
}

function onColumnHeaderFocusOut(column: ReturnType<typeof resolveUi5ResponsiveTableColumn>, event: FocusEvent) {
  const header = event.currentTarget as HTMLElement
  if (event.relatedTarget instanceof Node && header.contains(event.relatedTarget))
    return
  column.columnApi?.onfocusout()
}

function updateViewportWidth() {
  viewportWidth.value = window.innerWidth
}

async function observeGenericTable() {
  await nextTick()
  tableResizeObserver?.disconnect()
  const element = genericTableRoot.value
  if (!element || typeof ResizeObserver === 'undefined')
    return
  tableResizeObserver = new ResizeObserver((entries) => {
    genericContainerWidth.value = entries[0]?.contentRect.width ?? 0
  })
  tableResizeObserver.observe(element)
}

watch(genericTableRoot, () => {
  void observeGenericTable()
})

onMounted(() => {
  window.addEventListener('resize', updateViewportWidth, { passive: true })
  void observeGenericTable()
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateViewportWidth)
  tableResizeObserver?.disconnect()
  for (const column of attachedColumns) {
    if (column.getParent() === tableApi)
      column.setParent(null)
  }
  attachedColumns.clear()
})

function columnAlignment(align: Ui5ResponsiveTableColumn['hAlign']): CSSProperties {
  if (align === 'Center')
    return { textAlign: 'center' }
  const rtl = typeof document !== 'undefined'
    && (document.documentElement.dir.toLowerCase() === 'rtl' || getComputedStyle(document.documentElement).direction === 'rtl')
  if (align === 'End')
    return { textAlign: rtl ? 'left' : 'right' }
  if (align === 'Begin' || align === undefined)
    return { textAlign: rtl ? 'right' : 'left' }
  if (align === 'Left')
    return rtl ? { textAlign: 'left' } : {}
  if (align === 'Right')
    return rtl ? {} : { textAlign: 'right' }
  return {}
}

function columnHeaderAlignment(align: Ui5ResponsiveTableColumn['hAlign']): CSSProperties {
  const alignment = columnAlignment(align)
  const rtl = typeof document !== 'undefined'
    && (document.documentElement.dir.toLowerCase() === 'rtl' || getComputedStyle(document.documentElement).direction === 'rtl')
  const textAlign = alignment.textAlign
  const isLogicalStart = textAlign === undefined || textAlign === (rtl ? 'right' : 'left')
  return {
    justifyContent: textAlign === 'center' ? 'center' : isLogicalStart ? 'flex-start' : 'flex-end',
    ...alignment,
  }
}

function genericRowId(row: Ui5ResponsiveTableRow, index: number) {
  const key = bindingContextAt(index)?.getPath() ?? row[props.rowKey]
  return String(key ?? index)
}

const clipboardRowIdentity = createUi5ClipboardRowIdentity()
const clipboard = useUi5TableClipboard({
  plugins: () => showOverlay.value ? {} : props.clipboardPlugins ?? {},
  rowCount: () => genericRows.value.length,
  columnCount: () => genericColumnLayout.value.visible.length,
  identity: () => JSON.stringify([genericRows.value.map((row, index) => clipboardRowIdentity(row, bindingContextAt(index)?.getPath() ?? row[props.rowKey])), genericColumnLayout.value.visible.map(column => column.key)]),
  cellAt: ({ row, column }) => {
    const data = genericRows.value[row]
    const definition = genericColumnLayout.value.visible[column]
    if (!data || !definition)
      return
    return { row, column, rowData: data, columnKey: definition.key, value: cellValue(data, row, definition), context: bindingContextAt(row) }
  },
})

type ResponsiveTableAriaHasPopup = 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid'
/** sap.m.Column header menus announce their popup type (Dialog by default) in lower case. */
function headerMenuAriaHasPopup(menu: Ui5ResponsiveTableHeaderMenu | null | undefined): ResponsiveTableAriaHasPopup | undefined {
  return menu ? (menu.getAriaHasPopupType?.() ?? 'Dialog').toLowerCase() as ResponsiveTableAriaHasPopup : undefined
}
</script>

<template>
  <Ui5ListBase
    ref="listBase"
    v-bind="$attrs"
    class="sapMListTblCnt"
    :class="{ 'ui5-responsive-table--truncate-headers': truncateColumnHeaders }"
    data-sap-ui-pasteregion="true"
    :table-mode="true"
    :items="tableItems"
    :growing-unbound="true"
    :growing-threshold="growingThreshold"
    :growing-source="growingSource"
    :inset="inset"
    :width="width"
    :header-text="headerText || null"
    :footer-text="footerText || null"
    :show-no-data="showNoData"
    :no-data-text="noDataText || null"
    :show-separators="showSeparators"
    :header-level="headerLevel"
    :background-design="backgroundDesign"
    :aria-labelled-by="props.ariaLabelledBy"
    :table-column-count="Math.max(genericColumnLayout.visible.length, 1)"
    :table-has-popin="genericColumnLayout.popin.length > 0"
    :table-header-hidden="genericColumnLayout.visible.every(column => !column.header && !column.headerSlot)"
    :table-dummy-column="hasStrictDummyColumn ? (genericColumnLayout.popin.length ? 'beforeNavigated' : 'afterNavigated') : 'none'"
    :table-alternate-row-colors="alternateRowColors"
    :table-layout-auto="fixedLayout === false"
    :table-aria-role-description="getUi5ResponsiveTableRoleDescription(localeLanguage)"
    :table-aria-col-count="genericColumnLayout.visible.length"
    table-row-id-prefix="responsive-listItem-"
    :table-aria-row-index="tableAriaRowIndex"
    :table-aria-row-count="genericRows.length + genericGroupHeaderTotal + 1 + Number(hasGenericFooter)"
    v-on="listBaseListeners"
    @pointerdown="clipboard.pointerDown"
    @pointermove="clipboard.pointerMove"
    @pointerup="clipboard.pointerEnd"
    @pointercancel="clipboard.pointerEnd"
    @pointerleave="clipboard.pointerEnd"
    @keydown.capture="clipboard.keydown"
    @copy="clipboard.copy"
    @paste.capture="clipboard.paste"
    @paste="onPaste"
  >
    <template v-if="$slots.headerToolbar" #headerToolbar>
      <slot name="headerToolbar" />
    </template>
    <template v-if="$slots.infoToolbar" #infoToolbar>
      <slot name="infoToolbar" />
    </template>
    <template #tableHeaderCells>
      <th
        v-for="(column, columnIndex) in genericColumnLayout.visible"
        :id="column.id"
        :key="column.key"
        class="sapMTableTH sapMListTblCell sapMListTblHeaderCell sapMTblCellFocusable"
        :class="column.styleClass"
        role="columnheader"
        :data-ui5-clipboard-row="clipboardPlugins ? -1 : undefined"
        :data-ui5-clipboard-column="clipboardPlugins ? columnIndex : undefined"
        :aria-colindex="columnIndex + 1"
        :aria-sort="column.sortIndicator === 'Ascending' ? 'ascending' : column.sortIndicator === 'Descending' ? 'descending' : undefined"
        :aria-haspopup="headerMenuAriaHasPopup(column.headerMenu)"
        :aria-describedby="column.headerRequired ? requiredColumnDescriptionId : undefined"
        tabindex="-1"
        :style="{ width: column.width || undefined }"
        @click="openColumnHeaderMenu(column, $event)"
        @keydown.enter.self="onColumnHeaderContextMenu(column, $event)"
        @keydown.space.self="onColumnHeaderContextMenu(column, $event)"
        @contextmenu="onColumnHeaderContextMenu(column, $event)"
        @focusin="onColumnHeaderFocusIn(column, $event)"
        @focusout="onColumnHeaderFocusOut(column, $event)"
      >
        <div class="sapMColumnHeader" :class="{ sapMColumnHeaderActive: column.headerMenu }" :style="columnHeaderAlignment(column.hAlign)">
          <Ui5VNodeContent v-if="column.headerSlot" :nodes="column.headerSlot()" />
          <slot v-else name="columnHeader" :column="column">
            <span class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth sapMColumnHeaderContent" dir="auto" style="text-align: left" :title="truncateColumnHeaders ? column.header : undefined">{{ column.header }}</span>
          </slot>
        </div>
      </th>
    </template>
    <template #tableRowBefore="{ item }">
      <Ui5VNodeContent v-if="genericGroupHeaders[rowIndexOf(item)]?.length" :nodes="genericGroupHeaders[rowIndexOf(item)]!" />
    </template>
    <template #tableCells="{ item, selected }">
      <td
        v-for="(column, columnIndex) in genericColumnLayout.visible"
        :key="column.key"
        class="sapMListTblCell sapMTblCellFocusable"
        :class="[column.styleClass, { sapMListTblCellDup: isGenericDuplicateCell(rowIndexOf(item), column) }]"
        role="gridcell"
        :aria-colindex="leftModeCellCount + columnIndex + 1"
        :aria-selected="clipboard.selected(rowIndexOf(item), columnIndex) || (tableMode !== 'None' ? selected : undefined)"
        :data-ui5-clipboard-row="clipboardPlugins ? rowIndexOf(item) : undefined"
        :data-ui5-clipboard-column="clipboardPlugins ? columnIndex : undefined"
        :data-ui5-clipboard-selected="clipboard.selected(rowIndexOf(item), columnIndex) || undefined"
        tabindex="-1"
        :style="{ ...columnAlignment(column.hAlign), verticalAlign: column.vAlign === 'Inherit' ? undefined : column.vAlign?.toLowerCase() }"
      >
        <div v-if="isGenericDuplicateCell(rowIndexOf(item), column)" class="sapMListTblCellDupCnt">
          <slot name="cell" :item="rowOf(item)" :row="rowOf(item)" :column="column" :value="cellValue(rowOf(item), rowIndexOf(item), column)" :index="rowIndexOf(item)" :binding-context="bindingContextAt(rowIndexOf(item))">
            <span class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth" dir="auto" style="text-align: left">{{ cellValue(rowOf(item), rowIndexOf(item), column) }}</span>
          </slot>
        </div>
        <slot v-else name="cell" :item="rowOf(item)" :row="rowOf(item)" :column="column" :value="cellValue(rowOf(item), rowIndexOf(item), column)" :index="rowIndexOf(item)" :binding-context="bindingContextAt(rowIndexOf(item))">
          <span class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth" dir="auto" style="text-align: left">{{ cellValue(rowOf(item), rowIndexOf(item), column) }}</span>
        </slot>
      </td>
    </template>
    <template v-if="genericColumnLayout.popin.length" #tableRowAfter="{ item, selected, rowId, press, hover }">
      <!-- sap.m.TablePopin: part of its row item; a press presses the row, hovering hovers both (ColumnListItemRenderer#renderPopin). -->
      <tr :id="`${rowId}-sub`" class="sapMListTblSubRow" role="none" :data-sap-ui-related="rowId" @click="press" @mouseenter="hover(true)" @mouseleave="hover(false)">
        <td class="sapMListTblHighlightCell" role="none" />
        <td :id="`${rowId}-subcell`" class="sapMListTblSubRowCell" :colspan="Math.max(genericColumnLayout.visible.length + Number(hasStrictDummyColumn), 1) + selectionColumnCount" role="none">
          <div :id="`responsive-listItem-${item.id}-subcont`" class="sapMListTblSubCnt sapMTblCellFocusable" :class="`sapMListTblSubCnt${popinLayout}`" role="gridcell" :aria-colindex="leftModeCellCount + genericColumnLayout.visible.length + rightModeCellCount + 1" :aria-selected="tableMode !== 'None' ? selected : undefined" tabindex="-1">
            <div
              v-for="column in genericColumnLayout.popin"
              :key="column.key"
              class="sapMListTblSubCntRow"
              :class="[column.styleClass, { sapMListTblSubCntRowInline: column.popinDisplay === 'Inline' }]"
            >
              <div v-if="column.popinDisplay !== 'WithoutHeader'" class="sapMListTblSubCntHdr">
                <Ui5VNodeContent v-if="column.headerSlot" :nodes="column.headerSlot()" />
                <slot v-else name="columnHeader" :column="column">
                  <span class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth sapMColumnHeaderContent" dir="auto" style="text-align: left" :title="truncateColumnHeaders ? column.header : undefined">{{ column.header }}</span>
                </slot>
                <span class="sapMListTblSubCntSpr" data-popin-colon=":" />
              </div>
              <div class="sapMListTblSubCntVal sapMListTblSubCntValBlock">
                <slot name="cell" :item="rowOf(item)" :row="rowOf(item)" :column="column" :value="cellValue(rowOf(item), rowIndexOf(item), column)" :index="rowIndexOf(item)" :binding-context="bindingContextAt(rowIndexOf(item))">
                  <span class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth" dir="auto" style="text-align: left">{{ cellValue(rowOf(item), rowIndexOf(item), column) }}</span>
                </slot>
              </div>
            </div>
          </div>
        </td>
        <td class="sapMListTblNavigatedCell" role="none" />
      </tr>
    </template>
    <template v-if="hasGenericFooter" #tableFooterCells>
      <td
        v-for="(column, columnIndex) in genericColumnLayout.visible"
        :key="column.key"
        class="sapMListTblCell sapMListTblFooterCell"
        :class="column.styleClass"
        role="gridcell"
        :aria-colindex="columnIndex + 1"
        :style="{ ...columnAlignment(column.hAlign), width: column.width || undefined }"
      >
        <slot name="columnFooter" :column="column" :footer="column.footer" :value="column.footerText">
          <Ui5VNodeContent v-if="column.footerSlot" :nodes="column.footerSlot()" />
          <span v-else-if="column.footerText" class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ column.footerText }}</span>
        </slot>
      </td>
    </template>
    <template v-if="$slots.noData" #noData>
      <slot name="noData" />
    </template>
    <template #tableAfter>
      <span v-if="columnFocusAnnouncement" :id="columnFocusAnnouncementId" class="sapUiInvisibleText" aria-hidden="true">{{ columnFocusAnnouncement }}</span>
      <span v-if="hasRequiredGenericColumn" :id="requiredColumnDescriptionId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5SapMMessage(localeLanguage, 'CONTROL_IN_COLUMN_REQUIRED') }}</span>
      <span v-if="showOverlay" :id="overlayInvalidTextId" class="sapUiInvisibleText" aria-hidden="true">{{ gridTableMessages.TBL_TABLE_INVALID }}</span>
      <div v-if="showOverlay" :id="overlayId" class="sapUiOverlay sapMTableOverlay" role="region" tabindex="0" :aria-labelledby="overlayLabelledBy()" />
    </template>
  </Ui5ListBase>
</template>

<style scoped>
/* truncateColumnHeaders: one line per header, cut with an ellipsis. */
:global(.ui5-responsive-table--truncate-headers .sapMColumnHeader) {
  min-width: 0;
}
:global(.ui5-responsive-table--truncate-headers .sapMColumnHeaderContent) {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
[data-ui5-clipboard-selected] {
  box-shadow: inset 0 0 0 1px var(--sapContent_FocusColor);
  background: var(--sapList_SelectionBackgroundColor);
}

/* every column header fills its cell, so the hover and press highlight is as tall for a one-line header as for a multi-line one */
.sapMTableTH.sapMListTblHeaderCell {
  height: 1px;
}

.sapMTableTH.sapMListTblHeaderCell > .sapMColumnHeader {
  box-sizing: border-box;
  height: 100%;
}

:global(
  html:dir(rtl) .sapMList.sapMListTblCnt:not(.sapMTableSample) .sapMListTblHighlightCol + .sapMListTblHeaderCell
) {
  padding-left: 0;
  padding-right: 0.5rem;
}

:global(html:dir(rtl) .sapMList.sapMListTblCnt:not(.sapMTableSample) .sapMListTblHighlightCell + .sapMListTblCell) {
  padding-left: 0.5rem;
  padding-right: 1rem;
}

:global(html:dir(rtl) .sapMList.sapMListTblCnt:not(.sapMTableSample) .sapMListTblSubCntSpr) {
  padding-left: 0.5rem;
  padding-right: 0;
}
</style>
