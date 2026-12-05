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
import type { Ui5DataTableColumn, Ui5DataTableFilterControl, Ui5DataTableNavigationMode } from './ui5DataTable'
import type { Ui5GridTablePublicApi } from './ui5GridTable'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import type { Ui5TableColumnDefinition, Ui5TableColumnMoveEvent } from './ui5Table'
import type { Ui5TableVariantStore } from './ui5TableVariantStore'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { buildFilterConditions, copyFilterConditions, filterConditionOptions, matchesFilterConditions, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { computed, onScopeDispose, shallowRef, useId, useSlots, useTemplateRef, watch } from 'vue'
import Ui5DataTableFilterField from './internal/Ui5DataTableFilterField.vue'
import Ui5DataTablePaginator from './internal/Ui5DataTablePaginator.vue'
import { toGridTableColumn } from './odataTableColumns'
import Ui5Button from './Ui5Button.vue'
import { ui5DataTableMessages } from './ui5DataTableMessages'
import Ui5GridTable from './Ui5GridTable.vue'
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
  /** The columns, with the per-column filter settings of Ui5DataTableColumn. Ignored when `metadata` is set. */
  columnDefinitions?: Ui5DataTableColumn[]
  /** Build the columns from OData metadata (UI.LineItem by default). Set it when the table is created. */
  metadata?: ODataControlMetadataRequest
  /** The OData model the metadata columns read their rows from (when `rows` is not set). */
  model?: ODataModel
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
  columnDefinitions: () => [],
  metadata: undefined,
  model: undefined,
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
const variants = defineModel<ODataTableVariantCollection>('variants', { default: () => ({ items: [] }) })
const selectedVariant = defineModel<string>('selectedVariant')

const slots = useSlots()
const messages = useUi5Messages(ui5DataTableMessages)
const settingsMessages = useUi5MetadataTableSettingsMessages()
const generatedId = useId()
const tableId = computed(() => props.id ?? `ui5-data-table-${generatedId}`)
const gridTable = useTemplateRef<InstanceType<typeof Ui5GridTable>>('gridTable')
const tableSettings = useTemplateRef<InstanceType<typeof Ui5MetadataTableSettings>>('tableSettings')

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
  const value = props.rows?.find(row => row[path] != null)?.[path]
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
const settings = metadata ? metadata.settings : useODataTableSettings(fields)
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
  const hasFilter = props.showFilterRow && filterControl(column, field) !== 'none'
  const minWidth = Math.max(column.minWidth ?? 0, FILTER_COLUMN_MIN_WIDTH)
  const pixelWidth = column.width?.trim().match(/^([\d.]+)px$/i)
  return [{
    ...column,
    visible: visible && column.visible !== false,
    // The filter row replaces the column menu filter field; the header still shows the filtered icon.
    showFilterMenuEntry: props.showFilterRow ? false : column.showFilterMenuEntry,
    filtered: active || column.filtered,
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
  const rows = props.rows
  const conditions = validConditions.value
  return rows && Object.keys(conditions).length ? rows.filter(row => matchesFilterConditions(row, fields.value, conditions)) : rows
})

const list = shallowRef<ODataListBinding>()
function queryFilter() {
  const descriptors = fields.value.flatMap(field => validConditions.value[field.path] ? buildFilterConditions(field, validConditions.value[field.path]!) : [])
  return props.model ? serializeODataFilterInput(descriptors, props.model.version) || undefined : undefined
}
const dataPath = computed(() => props.metadata?.path)
watch(() => [props.rows, props.model, dataPath.value] as const, ([rows, model, path], _, onCleanup) => {
  list.value = undefined
  if (rows || !model || !path)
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

// ── Paging ──
const total = computed(() => clientRows.value ? clientRows.value.length : list.value?.length.value ?? list.value?.getLength() ?? 0)
const paging = useUi5DataTablePaging({ page, pageSize, total: () => total.value })
const paginated = computed(() => navigationMode.value === 'Paginated')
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
watch(() => [props.persistencyKey, store.value] as const, async ([key, current]) => {
  if (!current || !key)
    return
  const loaded = await current.load(key)
  if (loaded)
    variants.value = loaded
}, { immediate: true })
watch(variants, (collection) => {
  if (store.value && props.persistencyKey)
    void store.value.save(props.persistencyKey, collection)
}, { deep: true })

const navigationItems = computed(() => [
  { key: 'Scroll', text: messages.value.navigationScroll },
  { key: 'Paginated', text: messages.value.navigationPaginated },
])
const showingText = computed(() => {
  const shown = paginated.value ? paging.shownRange.value.to - paging.shownRange.value.from + (paging.shownRange.value.to ? 1 : 0) : total.value
  return formatUi5Message(messages.value.showing, shown, total.value)
})
const hasToolbarContent = computed(() => props.variantManagement || props.showNavigationModeSwitch || props.showFilterRow || props.showColumnSettings)
const forwardedSlots = computed(() => Object.keys(slots).filter(name => !['extension', 'footer'].includes(name)))

defineExpose({
  getGridTable: (): Ui5GridTablePublicApi | null => gridTable.value ?? null,
  getBinding: () => list.value,
  getSettings: () => settings,
  getPage: () => paging.page.value,
  setPage: (target: number) => paging.goTo(target),
  getPageCount: () => paging.pageCount.value,
  getFilterConditions: () => copyFilterConditions(filterConditions.value),
  setFilterConditions: (value: ODataFilterConditions) => {
    filterConditions.value = copyFilterConditions(value)
  },
  clearFilters,
})
</script>

<template>
  <Ui5GridTable
    :id="tableId"
    ref="gridTable"
    :threshold="serverScrollChunkSize"
    v-bind="$attrs"
    class="ui5-data-table"
    :class="{ 'ui5-data-table-with-filters': showFilterRow }"
    :rows="clientRows"
    :binding="list"
    :column-definitions="columns"
    :row-navigation="paginated ? 'Page' : 'Scroll'"
    :server-scroll-chunk-size="list ? serverScrollChunkSize : undefined"
    v-bind.prop="paginated ? { rowMode: { type: 'Fixed', rowCount: paging.pageSize.value }, firstVisibleRow: paging.firstRow.value } : {}"
    @column-resize="onColumnResize"
    @column-move="onColumnMove"
    @column-visibility="onColumnVisibility"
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
    <template v-if="hasToolbarContent || $slots.extension" #extension>
      <slot name="extension" />
      <div v-if="hasToolbarContent" class="ui5-data-table-toolbar sapMTB sapMTBNewFlex sapMTBStandard" role="toolbar">
        <Ui5ODataTableVariants
          v-if="variantManagement"
          v-model="variants"
          v-model:selected-key="selectedVariant"
          :settings="settings"
          :standard-state="metadata?.standardState.value"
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
          v-if="showNavigationModeSwitch"
          :id="`${tableId}-navigationMode`"
          :items="navigationItems"
          :selected-key="navigationMode"
          :aria-label="messages.navigationMode"
          @update:selected-key="navigationMode = $event as Ui5DataTableNavigationMode"
        />
      </div>
      <Ui5MetadataTableSettings v-if="showColumnSettings" ref="tableSettings" :settings="settings" columns-only />
    </template>
    <template v-if="paginated || $slots.footer" #footer>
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
</template>

<style scoped>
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
