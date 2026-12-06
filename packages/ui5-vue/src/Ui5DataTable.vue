<script setup lang="ts">
/**
 * A sap.ui.table.Table (Ui5GridTable) with the data-table conveniences of modern business UIs, kept in SAP markup,
 * theming and keyboard behaviour:
 * - a filter row under the column headers: per column a token field taking conditions (`=A`, `>10`, `1...5`, `!=x`,
 *   `*abc*`, `<empty>`), a Yes/No select for booleans or a multi-selection for fixed value lists;
 * - `navigationMode`: `Scroll` (the sap.ui.table virtual scrolling) or `Paginated` (page buttons, rows per page and
 *   "26–50 of 240" in the footer);
 * - columns from OData metadata (UI.LineItem, labels, filter and sort restrictions, value lists) or `columnDefinitions`;
 * - per-column settings (visibility, order, width) with sort, filter conditions, page size and navigation mode saved as
 *   views (`variantManagement` + `persistencyKey`).
 * Every Ui5GridTable prop, event and slot passes through; `getGridTable()` returns the full sap.ui.table API.
 */
import type { ODataControlDescriptor, ODataControlMetadataRequest, ODataControlOverrides } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterCondition, ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import type { ODataListBinding, ODataModel } from '@ui5-vue/odata/model'
import type { FunctionalComponent } from 'vue'
import type { Ui5DataTableColumn, Ui5DataTableFilterControl, Ui5DataTableNavigationMode, Ui5DataTableODataSections, Ui5DataTableSection, Ui5DataTableSectionPreferences, Ui5DataTableSectionTableOptions } from './ui5DataTable'
import type { Ui5GridTablePublicApi } from './ui5GridTable'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import type { Ui5TableColumnDefinition, Ui5TableColumnMoveEvent, Ui5TableRowMode, Ui5TableSortOrder } from './ui5Table'
import type { Ui5TableVariantStore } from './ui5TableVariantStore'
import type { ODataTableSettingsState } from './useODataTableSettings'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { buildFilterConditions, copyFilterConditions, filterConditionOptions, matchesFilterConditions, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { computed, h, onScopeDispose, ref, shallowReactive, shallowRef, toRaw, useId, useSlots, useTemplateRef, watch } from 'vue'
import { loadUi5DataTableODataSections } from './internal/loadUi5DataTableODataSections'
import { readUi5DataTableCollection } from './internal/readUi5DataTableCollection'
import Ui5DataTableFilterField from './internal/Ui5DataTableFilterField.vue'
import Ui5DataTablePaginator from './internal/Ui5DataTablePaginator.vue'
import Ui5DataTableSectionGrid from './internal/Ui5DataTableSectionGrid.vue'
import { copySectionPreferences, dataTableSectionPaths, dataTableSectionRows, matchDataTableSections } from './internal/ui5DataTableSections'
import Ui5DataTableSections from './internal/Ui5DataTableSections.vue'
import { useUi5DataTableSectionCounts } from './internal/useUi5DataTableSectionCounts'
import { toGridTableColumn } from './odataTableColumns'
import Ui5Button from './Ui5Button.vue'
import { applyUi5DataTableSort } from './ui5DataTable'
import { ui5DataTableMessages } from './ui5DataTableMessages'
import Ui5GridTable from './Ui5GridTable.vue'
import { useUi5GridTableMessages } from './ui5GridTableMessages'
import { useUi5MacroTableMessages } from './ui5MacroTableMessages'
import Ui5MetadataTableSettings from './Ui5MetadataTableSettings.vue'
import { useUi5MetadataTableSettingsMessages } from './ui5MetadataTableSettingsMessages'
import Ui5ODataTableVariants from './Ui5ODataTableVariants.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import { createUi5LocalStorageTableVariantStore } from './ui5TableVariantStore'
import { useODataTableMetadata } from './useODataTableMetadata'
import { useODataTableSettings } from './useODataTableSettings'
import { useUi5DataTablePaging } from './useUi5DataTablePaging'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  id?: string
  /** Client-side rows; filtered by the filter row before they reach the table. */
  rows?: DataRow[]
  /** Predefined entity hierarchy. Each expanded section with rows or an OData child collection has its own grid. */
  sections?: readonly Ui5DataTableSection[]
  /** Discover sections from a parent entity set on the OData model. Explicit sections take precedence. */
  odataSections?: Ui5DataTableODataSections
  /** Maximum visible rows in each nested grid. Additional rows are virtualized. */
  sectionVisibleRowCount?: number
  /** Configure individual child grids, including those discovered from OData parents. */
  sectionTableOptions?: (section: Ui5DataTableSection) => Ui5DataTableSectionTableOptions | undefined
  /** The columns, with the per-column filter settings of Ui5DataTableColumn. Ignored when `metadata` is set. */
  columnDefinitions?: Ui5DataTableColumn[]
  /** Build the columns from OData metadata (UI.LineItem by default). Set it when the table is created. */
  metadata?: ODataControlMetadataRequest
  /** OData model for section collection paths or for metadata rows when `rows` is not set. */
  model?: ODataModel
  /** Flat OData collection path. Defaults to the metadata path. */
  odataPath?: string
  /** For flat OData tables, fetch the whole collection up front and filter locally. */
  odataLoadMode?: 'Paged' | 'All'
  /** Field defaults and overrides for the metadata columns (labels, hidden fields, filter restrictions). */
  metadataOverrides?: ODataControlOverrides
  /** Column settings per column key, applied on top of the metadata or the column definitions. */
  columnOverrides?: Readonly<Record<string, Partial<Ui5DataTableColumn>>>
  pageSizes?: readonly number[]
  showFilterRow?: boolean
  /** Offer a dialog to show, hide, or reorder the columns. */
  showColumnSettings?: boolean
  /** Column keys hidden until a user chooses to show them. */
  defaultHiddenColumns?: readonly string[]
  /** Show the Scroll/Pages switch in the toolbar. */
  showNavigationModeSwitch?: boolean
  /** Show the views (variant management) in the toolbar. */
  variantManagement?: boolean
  /** The key the views are saved under; without it the views last for the page only. */
  persistencyKey?: string
  variantStore?: Ui5TableVariantStore
}>(), {
  id: undefined,
  rows: undefined,
  sections: undefined,
  odataSections: undefined,
  sectionVisibleRowCount: 10,
  sectionTableOptions: undefined,
  columnDefinitions: () => [],
  metadata: undefined,
  model: undefined,
  odataPath: undefined,
  odataLoadMode: 'Paged',
  metadataOverrides: undefined,
  columnOverrides: () => ({}),
  pageSizes: () => [10, 25, 50, 100],
  showFilterRow: true,
  showColumnSettings: true,
  defaultHiddenColumns: () => [],
  showNavigationModeSwitch: false,
  variantManagement: false,
  persistencyKey: undefined,
  variantStore: undefined,
})

type DataRow = Record<string, unknown>

const navigationMode = defineModel<Ui5DataTableNavigationMode>('navigationMode', { default: 'Paginated' })
const page = defineModel<number>('page', { default: 1 })
const pageSize = defineModel<number>('pageSize', { default: 25 })
const filterConditions = defineModel<ODataFilterConditions>('filterConditions', { default: () => ({}) })
const expandedSectionKeys = defineModel<readonly string[]>('expandedSectionKeys', { default: () => [] })
const variants = defineModel<ODataTableVariantCollection>('variants', { default: () => ({ items: [] }) })
const selectedVariant = defineModel<string>('selectedVariant')

const slots = useSlots()
const messages = useUi5Messages(ui5DataTableMessages)
const retryMessages = useUi5MacroTableMessages()
const gridMessages = useUi5GridTableMessages()
const settingsMessages = useUi5MetadataTableSettingsMessages()
const generatedId = useId()
const tableId = computed(() => props.id ?? `ui5-data-table-${generatedId}`)
const gridTable = useTemplateRef<InstanceType<typeof Ui5GridTable>>('gridTable')
const tableSettings = useTemplateRef<InstanceType<typeof Ui5MetadataTableSettings>>('tableSettings')
const SectionLayout: FunctionalComponent<{ nested: boolean, layoutAttrs: Record<string, unknown> }> = ({ nested, layoutAttrs }, { slots }) => {
  const content = slots.default?.() ?? []
  return nested
    ? h('div', {
        class: ['ui5-data-table-section-layout', layoutAttrs.class],
        style: [layoutAttrs.style, { width: layoutAttrs.width, display: layoutAttrs.visible === false ? 'none' : undefined }],
      }, content)
    : content[0]
}
SectionLayout.props = ['nested', 'layoutAttrs']
const sectionHeaderRowMode: Ui5TableRowMode = { type: 'Fixed', rowCount: 0 }
const sectionScrollOffset = shallowRef(0)
const fullRows = shallowRef<DataRow[]>()
const fullLoadStatus = shallowRef<'Loading' | 'Error'>()
const fullLoadRetry = ref(0)
const loadedSections = shallowRef<Ui5DataTableSection[]>()
const parentLoadStatus = shallowRef<'Loading' | 'Error'>()
const parentLoadRetry = ref(0)
const automaticSectionSource = computed(() => {
  const source = props.sections ? undefined : props.odataSections
  return source ? { ...source, navigationProperties: source.navigationProperties?.slice() } : undefined
})
const sections = computed(() => props.sections ?? (automaticSectionSource.value ? loadedSections.value ?? [] : undefined))

watch([() => props.model, automaticSectionSource, parentLoadRetry], async ([model, source], _, onCleanup) => {
  loadedSections.value = undefined
  parentLoadStatus.value = undefined
  if (!source)
    return
  if (!model) {
    parentLoadStatus.value = 'Error'
    return
  }
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  parentLoadStatus.value = 'Loading'
  try {
    const next = await loadUi5DataTableODataSections(model, source, controller.signal)
    if (!controller.signal.aborted) {
      loadedSections.value = next
      parentLoadStatus.value = undefined
    }
  }
  catch {
    if (!controller.signal.aborted)
      parentLoadStatus.value = 'Error'
  }
}, { immediate: true })

// ── Fields: one ODataControlDescriptor per column, from the metadata or derived from the column definitions ──
const metadata = props.metadata ? useODataTableMetadata(() => props.metadata!, () => props.metadataOverrides) : undefined

function columnKey(column: Ui5TableColumnDefinition) {
  return column.id ?? column.property
}

function columnLabel(column: Ui5TableColumnDefinition) {
  return typeof column.label === 'string' || typeof column.label === 'number' ? String(column.label) : column.name ?? column.property
}

/** The Edm type of a hand-written column: from its filter field, else from the first value in the rows. */
function inferredEdmType(path: string): string {
  let value: unknown
  const segments = path.split('/')
  const source = sections.value ? dataTableSectionRows(sections.value) : props.rows ?? fullRows.value ?? []
  for (const row of source) {
    value = Object.hasOwn(row, path) || segments.length === 1
      ? row[path]
      : segments.reduce<unknown>((object, segment) => typeof object === 'object' && object !== null ? (object as DataRow)[segment] : undefined, row)
    if (value != null)
      break
  }
  if (typeof value === 'number')
    return Number.isInteger(value) ? 'Edm.Int64' : 'Edm.Decimal'
  if (typeof value === 'boolean')
    return 'Edm.Boolean'
  if (value instanceof Date)
    return 'Edm.DateTimeOffset'
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return 'Edm.Date'
  return 'Edm.String'
}

const definitionFields = computed<ODataControlDescriptor[]>(() => props.columnDefinitions.map((column) => {
  const path = column.filterProperty ?? column.property
  return column.filterField ?? {
    key: columnKey(column),
    path,
    label: columnLabel(column),
    edmType: inferredEdmType(path),
    filterable: column.filterable !== false && column.filterProperty !== null,
    sortable: column.sortable !== false,
  }
}))

const fields = computed<readonly ODataControlDescriptor[]>(() => metadata ? metadata.fields.value : definitionFields.value)
const tableSettingsState = metadata ? metadata.settings : useODataTableSettings(fields)
const sectionStates = shallowReactive(new Map<string, Ui5DataTableSectionPreferences>())
const settings = {
  ...tableSettingsState,
  getState(): ODataTableSettingsState {
    const state = tableSettingsState.getState()
    if (sectionStates.size)
      state.sectionPreferences = Object.fromEntries([...sectionStates].map(([key, preferences]) => [key, copySectionPreferences(preferences)]))
    return state
  },
  applyState(state: ODataTableSettingsState) {
    tableSettingsState.applyState(state)
    sectionStates.clear()
    for (const [key, preferences] of Object.entries(state.sectionPreferences ?? {}))
      sectionStates.set(key, copySectionPreferences(preferences))
  },
}
watch(() => props.defaultHiddenColumns, keys => settings.setDefaultHiddenColumns(keys), { immediate: true })

// ── Columns: settings order and visibility, per-column overrides, filter state ──
const FILTER_COLUMN_MIN_WIDTH = 128
const definitionByKey = computed(() => new Map(props.columnDefinitions.map(column => [columnKey(column), column])))

function filterControl(column: Ui5DataTableColumn, field: ODataControlDescriptor): Ui5DataTableFilterControl {
  if (column.filterControl)
    return column.filterControl
  if (column.filterable === false || field.filterable === false || field.hiddenFilter)
    return 'none'
  if (field.edmType === 'Edm.Boolean')
    return 'boolean'
  return field.valueListFixedValues ? 'select' : 'tokens'
}

const columns = computed<Ui5DataTableColumn[]>(() => settings.columns.value.flatMap(({ field, visible }) => {
  const base: Ui5DataTableColumn = metadata
    ? { ...toGridTableColumn(field), id: field.key, filterField: field }
    : { ...definitionByKey.value.get(field.key)!, filterField: field }
  if (!base.property)
    return []
  const width = settings.widths.value[field.key]
  const column: Ui5DataTableColumn = { ...base, ...(width ? { width } : {}), ...props.columnOverrides[field.key] }
  const active = (filterConditions.value[field.path]?.length ?? 0) > 0
  const sortPath = column.sortProperty ?? column.property
  const sorter = sections.value ? settings.sorters.value.find(sorter => sorter.path === sortPath) : undefined
  const hasFilter = props.showFilterRow && filterControl(column, field) !== 'none'
  const minWidth = Math.max(column.minWidth ?? 0, FILTER_COLUMN_MIN_WIDTH)
  const pixelWidth = column.width?.trim().match(/^([\d.]+)px$/i)
  return [{
    ...column,
    visible: visible && column.visible !== false,
    // The filter row replaces the column menu filter field; the header still shows the filtered icon.
    showFilterMenuEntry: props.showFilterRow ? false : column.showFilterMenuEntry,
    filtered: active || column.filtered,
    ...(sections.value ? { grouped: false, sorted: Boolean(sorter), sortOrder: sorter ? (sorter.descending ? 'Descending' : 'Ascending') : 'None' } : {}),
    // Also clamp pixel widths restored from older saved views while the filter row is visible.
    ...(hasFilter
      ? { minWidth, ...(pixelWidth && Number(pixelWidth[1]) < minWidth ? { width: `${minWidth}px` } : {}) }
      : {}),
  }]
}))

const fieldByKey = computed(() => new Map(fields.value.map(field => [field.key, field])))
function fieldOf(column: Ui5TableColumnDefinition) {
  return fieldByKey.value.get(columnKey(column))
}
function controlOf(column: Ui5TableColumnDefinition): Ui5DataTableFilterControl {
  const field = fieldOf(column)
  return field ? filterControl(column as Ui5DataTableColumn, field) : 'none'
}
function maxConditionsOf(column: Ui5TableColumnDefinition) {
  const field = fieldOf(column)
  return (column as Ui5DataTableColumn).maxConditions ?? (field && !filterConditionOptions(field).multiple ? 1 : undefined)
}

// ── Filter conditions: the v-model, the settings (for views) and the query stay in step ──
watch(filterConditions, (value) => {
  if (JSON.stringify(value) !== JSON.stringify(settings.filterConditions.value))
    settings.setFilterConditions(value)
}, { immediate: true, deep: true })
watch(settings.filterConditions, (value) => {
  if (JSON.stringify(value) !== JSON.stringify(filterConditions.value))
    filterConditions.value = copyFilterConditions(value)
}, { deep: true })

function setConditions(field: ODataControlDescriptor, conditions: ODataFilterCondition[]) {
  const next = { ...filterConditions.value }
  if (conditions.length)
    next[field.path] = conditions
  else
    delete next[field.path]
  filterConditions.value = next
}

function clearFilters() {
  filterConditions.value = {}
}

const validConditions = computed<ODataFilterConditions>(() => Object.fromEntries(fields.value.flatMap((field) => {
  const conditions = filterConditions.value[field.path]
  return conditions?.length && !validateFilterConditions(field, conditions) ? [[field.path, conditions]] : []
})))
const activeFilterLabels = computed(() => fields.value.filter(field => validConditions.value[field.path]).map(field => field.label))

function getLocalValue(path: string) {
  const conditions = validConditions.value[path]
  const condition = conditions?.[0]
  if (conditions?.length === 1 && condition?.operator === 'EQ' && !condition.exclude)
    return { value1: condition.value, edmType: fields.value.find(field => field.path === path)?.edmType }
}

// ── Rows: client rows filtered here; otherwise an OData list binding with $filter and $count ──
const clientRows = computed(() => {
  const rows = sections.value ? [] : props.rows ?? fullRows.value
  const conditions = validConditions.value
  return rows && Object.keys(conditions).length ? rows.filter(row => matchesFilterConditions(row, fields.value, conditions)) : rows
})
const sectionPaths = computed(() => [...new Set(dataTableSectionPaths(sections.value ?? []))])
const serverFilter = computed(queryFilter)
const sectionCounts = useUi5DataTableSectionCounts(() => props.model, () => sectionPaths.value, () => serverFilter.value)
const sectionMatches = computed(() => {
  if (!sections.value)
    return []
  const conditions = validConditions.value
  const descriptors = fields.value
  return matchDataTableSections(sections.value, Object.keys(conditions).length
    ? row => matchesFilterConditions(row, descriptors, conditions)
    : undefined, sectionCounts.counts.value)
})
const expandedKeys = computed(() => new Set(expandedSectionKeys.value))
const sectionSorters = computed(() => settings.sorters.value)
const getSectionState = (key: string) => sectionStates.get(key)

function toggleSection(key: string) {
  const current = expandedSectionKeys.value
  expandedSectionKeys.value = expandedKeys.value.has(key) ? current.filter(expanded => expanded !== key) : [...current, key]
}

function onSectionSort(event: { column?: Ui5TableColumnDefinition, sortOrder: Ui5TableSortOrder, columnAdded: boolean, defaultPrevented: boolean }) {
  if (!sections.value || event.defaultPrevented || !event.column?.sortProperty)
    return
  settings.sorters.value = applyUi5DataTableSort(settings.sorters.value, event.column.sortProperty, event.sortOrder, event.columnAdded)
}

const list = shallowRef<ODataListBinding>()
function queryFilter() {
  const descriptors = fields.value.flatMap(field => validConditions.value[field.path] ? buildFilterConditions(field, validConditions.value[field.path]!) : [])
  return props.model ? serializeODataFilterInput(descriptors, props.model.version) || undefined : undefined
}
const dataPath = computed(() => props.odataPath ?? props.metadata?.path)
const flatODataSource = computed(() => !sections.value && !props.rows ? props.model : undefined)
watch([flatODataSource, dataPath, () => props.odataLoadMode], ([model, path, mode], _, onCleanup) => {
  list.value = undefined
  if (!model || !path || mode !== 'Paged')
    return
  const binding = model.bindList(path, {
    $count: model.version === '4.0' ? true : undefined,
    $$countOnce: true,
    $filter: queryFilter(),
    $orderby: settings.appliedSorters.value.map(sorter => `${sorter.path} ${sorter.descending ? 'desc' : 'asc'}`).join(',') || undefined,
  })
  list.value = binding
  onCleanup(() => binding.destroy())
}, { immediate: true })
onScopeDispose(() => list.value?.destroy())

watch([flatODataSource, dataPath, () => props.odataLoadMode, fullLoadRetry], async ([model, path, mode], _, onCleanup) => {
  fullRows.value = undefined
  fullLoadStatus.value = undefined
  if (!model || !path || mode !== 'All')
    return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  fullLoadStatus.value = 'Loading'
  try {
    const rows = await readUi5DataTableCollection(model, path, controller.signal)
    if (!controller.signal.aborted) {
      fullRows.value = rows
      fullLoadStatus.value = undefined
    }
  }
  catch {
    if (!controller.signal.aborted)
      fullLoadStatus.value = 'Error'
  }
}, { immediate: true })

// ── Paging ──
const total = computed(() => sections.value
  ? sectionMatches.value.reduce((count, match) => count + match.matchCount, 0)
  : clientRows.value?.length ?? list.value?.length.value ?? list.value?.getLength() ?? 0)
const paging = useUi5DataTablePaging({ page, pageSize, total: () => sections.value ? 0 : total.value })
const paginated = computed(() => !sections.value && navigationMode.value === 'Paginated')
const serverScrollChunkSize = 32
watch([list, paginated, paging.pageSize], ([binding, pages, size]) => {
  binding?.setRequestPageSize(pages ? size : undefined)
}, { immediate: true })
watch(queryFilter, (filter) => {
  const binding = list.value
  if (!binding)
    return
  // Move the grid off the old page before the refresh clears the binding's row count.
  paging.reset()
  gridTable.value?.setFirstVisibleRow(0)
  void binding.changeParameters({ $filter: filter })
})
watch(validConditions, () => {
  paging.reset()
  gridTable.value?.clearSelection()
}, { deep: true })
watch(pageSize, () => paging.reset())

// ── Settings for views: page size and navigation mode travel with the columns, sort and filters ──
watch([pageSize, navigationMode], ([size, mode]) => {
  if (settings.pageSize.value !== size)
    settings.setPageSize(size)
  if (settings.navigationMode.value !== mode)
    settings.setNavigationMode(mode)
}, { immediate: true })
watch(settings.pageSize, (size) => {
  if (size && size !== pageSize.value)
    pageSize.value = size
})
watch(settings.navigationMode, (mode) => {
  if (mode && mode !== navigationMode.value)
    navigationMode.value = mode
})

function onColumnResize(event: { column: Ui5TableColumnDefinition, width: string }) {
  const field = fieldOf(event.column)
  const pixels = Number.parseFloat(event.width)
  if (field && Number.isFinite(pixels))
    settings.setWidth(field, pixels)
}
function onColumnMove(event: Ui5TableColumnMoveEvent) {
  const key = columnKey(event.column)
  const order = settings.columns.value.map(({ field, visible }) => ({ key: field.key, visible }))
  const from = order.findIndex(item => item.key === key)
  if (from < 0)
    return
  const [moved] = order.splice(from, 1)
  order.splice(Math.max(0, Math.min(order.length, event.newPos)), 0, moved!)
  settings.setPreferences(order)
}
function onColumnVisibility(event: { column: Ui5TableColumnDefinition, newVisible: boolean }) {
  const key = columnKey(event.column)
  settings.setPreferences(settings.columns.value.map(({ field, visible }) => ({ key: field.key, visible: field.key === key ? event.newVisible : visible })))
}

const store = computed(() => props.variantManagement && props.persistencyKey ? props.variantStore ?? createUi5LocalStorageTableVariantStore() : undefined)
const loadingVariants = ref(false)
let justLoaded: ODataTableVariantCollection | undefined
watch(() => [props.persistencyKey, store.value] as const, async ([key, current], _, onCleanup) => {
  loadingVariants.value = Boolean(key && current)
  if (!current || !key)
    return
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  try {
    const loaded = await current.load(key)
    if (!cancelled && loaded) {
      justLoaded = toRaw(loaded)
      variants.value = loaded
    }
  }
  catch {
    // The table can still use views supplied in memory when the store is unavailable.
  }
  finally {
    if (!cancelled)
      loadingVariants.value = false
  }
}, { immediate: true })
watch(variants, (collection) => {
  const restored = toRaw(collection) === justLoaded
  justLoaded = undefined
  if (!restored && !loadingVariants.value && store.value && props.persistencyKey)
    void store.value.save(props.persistencyKey, collection)
}, { deep: true })

const navigationItems = computed(() => [
  { key: 'Scroll', text: messages.value.navigationScroll },
  { key: 'Paginated', text: messages.value.navigationPaginated },
])
const showingText = computed(() => {
  if (sections.value) {
    if (parentLoadStatus.value)
      return ''
    if (sectionMatches.value.some(match => !match.countKnown))
      return serverFilter.value && !sectionCounts.failed.value ? messages.value.checkingSections : ''
    return formatUi5Message(messages.value.matchingRows, total.value)
  }
  const shown = paginated.value ? paging.shownRange.value.to - paging.shownRange.value.from + (paging.shownRange.value.to ? 1 : 0) : total.value
  return formatUi5Message(messages.value.showing, shown, total.value)
})
const hasToolbarContent = computed(() => props.variantManagement || (!sections.value && props.showNavigationModeSwitch) || props.showFilterRow || props.showColumnSettings)
const forwardedSlots = computed(() => Object.keys(slots).filter(name => !['extension', 'footer', 'sectionHeader'].includes(name)))
const sectionGridSlots = ['cell', 'columnHeader', 'rowAction', 'noData'] as const
const sectionGridAttributeNames = new Set([
  'density',
  'rowkey',
  'rowheight',
  'fixedcolumncount',
  'selectionmode',
  'selectionbehavior',
  'enableselectall',
  'rowactioncount',
  'rowactiontemplate',
  'rowsettingstemplate',
  'enablecellfilter',
  'alternaterowcolors',
  'enablecustomfilter',
  'contextmenu',
  'showcolumnvisibilitymenu',
  'onrowselectionchange',
  'oncellclick',
  'oncellcontextmenu',
  'onrowactionclick',
])

function sectionGridAttrs(attrs: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(attrs).filter(([name]) => sectionGridAttributeNames.has(name.replaceAll('-', '').toLowerCase())))
}

function headerGridAttrs({ class: _class, style: _style, width: _width, ...attrs }: Record<string, unknown>) {
  return attrs
}

function setPage(target: number) {
  if (!sections.value)
    paging.goTo(target)
}

defineExpose({
  getGridTable: (): Ui5GridTablePublicApi | null => gridTable.value ?? null,
  getBinding: () => list.value,
  getSettings: () => settings,
  getPage: () => paging.page.value,
  setPage,
  getPageCount: () => paging.pageCount.value,
  getFilterConditions: () => copyFilterConditions(filterConditions.value),
  setFilterConditions: (value: ODataFilterConditions) => {
    filterConditions.value = copyFilterConditions(value)
  },
  clearFilters,
})
</script>

<template>
  <SectionLayout :nested="!!sections" :layout-attrs="$attrs">
    <Ui5GridTable
      :id="tableId"
      ref="gridTable"
      :threshold="serverScrollChunkSize"
      v-bind="sections ? headerGridAttrs($attrs) : $attrs"
      class="ui5-data-table"
      :class="{ 'ui5-data-table-with-filters': showFilterRow }"
      :rows="clientRows"
      :binding="list"
      :column-definitions="columns"
      :row-navigation="paginated ? 'Page' : 'Scroll'"
      :horizontal-scroll-offset="sections ? sectionScrollOffset : undefined"
      :server-scroll-chunk-size="list ? serverScrollChunkSize : undefined"
      v-bind.prop="{
        ...(sections
          ? { rowMode: sectionHeaderRowMode, firstVisibleRow: 0, enableGrouping: false, enableSelectAll: false, showNoData: false }
          : paginated ? { rowMode: { type: 'Fixed', rowCount: paging.pageSize.value }, firstVisibleRow: paging.firstRow.value } : {}),
        ...(fullLoadStatus === 'Loading' ? { busy: true, showNoData: false } : {}),
      }"
      @column-resize="onColumnResize"
      @column-move="onColumnMove"
      @column-visibility="onColumnVisibility"
      @sort="onSectionSort"
      @update:horizontal-scroll-offset="sectionScrollOffset = $event"
    >
      <template v-for="name in forwardedSlots" :key="name" #[name]="scope">
        <slot :name="name" v-bind="scope ?? {}" />
      </template>
      <template v-if="showFilterRow" #headerRow="{ column }">
        <Ui5DataTableFilterField
          v-if="fieldOf(column) && controlOf(column) !== 'none'"
          :id="`${tableId}-filter-${columnKey(column)}`"
          :field="fieldOf(column)!"
          :conditions="filterConditions[fieldOf(column)!.path] ?? []"
          :label="columnLabel(column)"
          :control="controlOf(column) as Exclude<Ui5DataTableFilterControl, 'none'>"
          :max-conditions="maxConditionsOf(column)"
          :model="model"
          :get-local-value="getLocalValue"
          @update:conditions="setConditions(fieldOf(column)!, $event)"
        />
      </template>
      <template v-if="hasToolbarContent || $slots.extension || fullLoadStatus === 'Error'" #extension>
        <slot name="extension" />
        <div v-if="fullLoadStatus === 'Error'" class="ui5-data-table-section-error" role="alert">
          {{ messages.collectionLoadError }}
          <Ui5Button :text="retryMessages.retry" type="Transparent" @press="fullLoadRetry++" />
        </div>
        <div v-if="hasToolbarContent" class="ui5-data-table-toolbar sapMTB sapMTBNewFlex sapMTBStandard" role="toolbar">
          <Ui5ODataTableVariants
            v-if="variantManagement"
            v-model="variants"
            v-model:selected-key="selectedVariant"
            :settings="settings"
            :standard-state="metadata?.standardState.value"
            :ready="!loadingVariants"
          />
          <span class="ui5-data-table-status" role="status" aria-live="polite">
            {{ showingText }}<template v-if="activeFilterLabels.length"> · {{ formatUi5Message(messages.activeFilters, activeFilterLabels.join(', ')) }}</template>
          </span>
          <span class="ui5-data-table-toolbar-spacer" />
          <Ui5Button
            v-if="showColumnSettings"
            :id="`${tableId}-columns`"
            icon="sap-icon://action-settings"
            :text="settingsMessages.columns"
            :enabled="columns.length > 0"
            type="Transparent"
            @press="tableSettings?.openColumns()"
          />
          <Ui5Button
            v-if="showFilterRow && activeFilterLabels.length"
            :id="`${tableId}-clearFilters`"
            type="Transparent"
            icon="sap-icon://clear-filter"
            :text="messages.clearAllFilters"
            @press="clearFilters"
          />
          <Ui5SegmentedButton
            v-if="showNavigationModeSwitch && !sections"
            :id="`${tableId}-navigationMode`"
            :items="navigationItems"
            :selected-key="navigationMode"
            :aria-label="messages.navigationMode"
            @update:selected-key="navigationMode = $event as Ui5DataTableNavigationMode"
          />
        </div>
        <Ui5MetadataTableSettings v-if="showColumnSettings" ref="tableSettings" :settings="settings" columns-only />
      </template>
      <template v-if="paginated || (!sections && $slots.footer)" #footer>
        <slot name="footer" />
        <Ui5DataTablePaginator
          v-if="paginated"
          :id="`${tableId}-paginator`"
          :page="paging.page.value"
          :page-count="paging.pageCount.value"
          :page-size="paging.pageSize.value"
          :page-sizes="pageSizes"
          :total="paging.total.value"
          :from="paging.shownRange.value.from"
          :to="paging.shownRange.value.to"
          @update:page="paging.goTo"
          @update:page-size="pageSize = $event"
        />
      </template>
    </Ui5GridTable>
    <template v-if="sections">
      <div v-if="parentLoadStatus === 'Loading'" class="ui5-data-table-section-empty" role="status">
        {{ messages.loadingParents }}
      </div>
      <div v-else-if="parentLoadStatus === 'Error'" class="ui5-data-table-section-error" role="alert">
        {{ messages.parentLoadError }}
        <Ui5Button :text="retryMessages.retry" type="Transparent" @press="parentLoadRetry++" />
      </div>
      <div v-if="sectionCounts.failed.value" class="ui5-data-table-section-error" role="alert">
        {{ messages.sectionCountError }}
        <Ui5Button :text="retryMessages.retry" type="Transparent" @press="sectionCounts.retry" />
      </div>
      <Ui5DataTableSections
        v-if="sectionMatches.length"
        :matches="sectionMatches"
        :expanded-keys="expandedKeys"
        :level="1"
        :id-prefix="tableId"
        @toggle="toggleSection"
      >
        <template v-if="$slots.sectionHeader" #header="scope">
          <slot name="sectionHeader" v-bind="scope" />
        </template>
        <template #table="{ section, rows: sectionRows, labelledBy }">
          <Ui5DataTableSectionGrid
            v-if="!loadingVariants"
            :id="`${labelledBy}-grid`"
            v-model:horizontal-scroll-offset="sectionScrollOffset"
            :show-column-visibility-menu="showColumnSettings"
            v-bind="sectionGridAttrs($attrs)"
            :labelled-by="labelledBy"
            :rows="sectionRows"
            :model="model"
            :odata-path="section.odataPath"
            :filter="serverFilter"
            :columns="columns"
            :sorters="sectionSorters"
            :max-visible-rows="sectionVisibleRowCount"
            :section="section"
            :configure="sectionTableOptions"
            :get-state="getSectionState"
            @update:state="sectionStates.set(section.key, $event)"
          >
            <template v-for="name in sectionGridSlots.filter(name => $slots[name])" :key="name" #[name]="scope">
              <slot :name="name" v-bind="{ ...scope, section }" />
            </template>
          </Ui5DataTableSectionGrid>
        </template>
      </Ui5DataTableSections>
      <div v-else-if="!parentLoadStatus" class="ui5-data-table-section-empty">
        <slot name="noData">
          {{ gridMessages.TBL_NO_DATA }}
        </slot>
      </div>
      <slot name="footer" />
    </template>
  </SectionLayout>
</template>

<style scoped>
.ui5-data-table-section-layout {
  min-inline-size: 0;
}

.ui5-data-table-section-layout :deep(.ui5-grid-table-scroll) {
  margin-inline-end: 16px;
}

.ui5-data-table-section-empty {
  padding: 1rem;
  text-align: center;
  color: var(--sapList_TextColor);
}

.ui5-data-table-section-error {
  padding-inline: 1rem;
  color: var(--sapNegativeTextColor);
}

.ui5-data-table {
  min-inline-size: 0;
  max-inline-size: 100%;
}

.ui5-data-table :deep(.sapUiTableCnt) {
  border-inline-end: 1px solid var(--sapList_HeaderBorderColor);
}

.ui5-data-table.ui5-grid-table-explicit-row-mode:not(.sapUiTableVScr) :deep(.sapUiTableCnt)::after {
  inset-inline: 0;
  inline-size: auto;
}

/* Both panes start their data rows one pixel after the measured header. */
.ui5-data-table-with-filters.sapUiTableCHdr.sapUiTableRowSelectors :deep(.ui5-grid-table-row-header-cell) {
  height: var(--ui5-vue-table-header-content-height);
  min-height: var(--ui5-vue-table-header-content-height);
  margin-bottom: 1px;
}

.ui5-data-table-with-filters.sapUiTableCHdr :deep(.ui5-grid-table-row-header-cell)::after,
.ui5-data-table-with-filters.sapUiTableCHdr.sapUiTableRowHighlights::after {
  content: none;
}

.ui5-data-table-with-filters.sapUiTableCHdr.sapUiTableRowSelectors :deep(.ui5-grid-table-row-header > .sapUiTableRow) {
  top: auto;
}

.ui5-data-table.ui5-data-table-with-filters.sapUiTable.sapUiTableCHdr :deep(.sapUiTableCnt)::after {
  top: var(--ui5-vue-table-header-content-height);
  inset-inline: 0;
  inline-size: auto;
}

.ui5-data-table-with-filters.sapUiTableCHdr :deep(.ui5-grid-table-scroll.sapUiTableHSb) {
  background-image: none;
}

.ui5-data-table :deep(.ui5-grid-table-header-extra-row > .ui5-grid-table-header-extra-cell) {
  vertical-align: top;
}

.ui5-data-table-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  min-block-size: 2.75rem;
  block-size: auto;
  padding-inline: 0.5rem;
}
.ui5-data-table-status {
  min-inline-size: 0;
  white-space: normal;
  overflow-wrap: anywhere;
  color: var(--sapContent_LabelColor);
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
}
.ui5-data-table-toolbar-spacer {
  flex: 1 1 auto;
}
</style>
