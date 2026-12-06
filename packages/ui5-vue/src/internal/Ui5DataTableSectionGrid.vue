<script setup lang="ts">
import type { ODataControlMetadataRequest } from '@ui5-vue/odata/controlMetadata'
import type { ODataListBinding, ODataModel, ODataSorter } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5DataTableSection, Ui5DataTableSectionPreferences, Ui5DataTableSectionTableOptions } from '../ui5DataTable'
import type { Ui5TableColumnDefinition, Ui5TableColumnMoveEvent, Ui5TableRowMode, Ui5TableSortOrder } from '../ui5Table'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { computed, reactive, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { toGridTableColumn } from '../odataTableColumns'
import Ui5Button from '../Ui5Button.vue'
import { applyUi5DataTableSort } from '../ui5DataTable'
import { ui5DataTableMessages } from '../ui5DataTableMessages'
import Ui5GridTable from '../Ui5GridTable.vue'
import { useUi5MacroTableMessages } from '../ui5MacroTableMessages'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  rows: readonly Record<string, unknown>[]
  model?: ODataModel
  odataPath?: string
  filter?: string
  columns: Ui5TableColumnDefinition[]
  sorters: readonly ODataSorter[]
  maxVisibleRows: number
  labelledBy: string
  horizontalScrollOffset?: number
  section: Ui5DataTableSection
  configure?: (section: Ui5DataTableSection) => Ui5DataTableSectionTableOptions | undefined
  getState: (key: string) => Ui5DataTableSectionPreferences | undefined
}>()

const emit = defineEmits<{
  'update:state': [state: Ui5DataTableSectionPreferences]
  'update:horizontalScrollOffset': [offset: number]
}>()

const grid = useTemplateRef<InstanceType<typeof Ui5GridTable>>('grid')
const messages = useUi5Messages(ui5DataTableMessages)
const retryMessages = useUi5MacroTableMessages()
const binding = shallowRef<ODataListBinding>()
const retry = ref(0)
const rows = computed(() => binding.value ? undefined : [...props.rows])
const options = computed(() => props.section.tableOptions ?? props.configure?.(props.section))
const state = computed(() => props.getState(props.section.key))
const savedColumns = computed(() => state.value?.columns)
const savedColumnOrder = computed(() => state.value?.columnOrder)
const metadataRequest = computed<ODataControlMetadataRequest | undefined>(() => {
  if (options.value?.columnDefinitions)
    return undefined
  const request = options.value?.metadata
  if (request !== true)
    return request
  const { model, odataPath: path } = props
  if (!model || !path)
    return undefined
  return model.version === '4.0'
    ? { version: 4, model: model as ODataV4Model, path }
    : { version: 2, model: model as ODataV2Model, path }
})
const metadata = useODataControlMetadata(() => metadataRequest.value, () => options.value?.metadataOverrides ?? {})
const independentLayout = computed(() => Boolean(options.value?.columnDefinitions || metadataRequest.value
  || options.value?.metadataOverrides?.fields || options.value?.additionalColumns?.length || options.value?.columnOverrides
  || savedColumnOrder.value || savedColumns.value || state.value?.fixedColumnCount !== undefined))
function columnKey(column: Ui5TableColumnDefinition) {
  return column.id ?? column.property
}
const baseColumns = computed(() => {
  const source = options.value?.columnDefinitions
    ?? (metadata.fields.value.length || options.value?.metadataOverrides?.fields
      ? metadata.fields.value.map(field => toGridTableColumn(field, { id: field.key }))
      : props.columns)
  const columns = [...source, ...options.value?.additionalColumns ?? []].map((column) => {
    const key = columnKey(column)
    const preferences = savedColumns.value && Object.hasOwn(savedColumns.value, key) ? savedColumns.value[key] : undefined
    return { ...column, ...options.value?.columnOverrides?.[key], ...preferences }
  })
  if (savedColumnOrder.value) {
    const order = new Map(savedColumnOrder.value.map((key, index) => [key, index]))
    const position = (column: Ui5TableColumnDefinition) => order.get(columnKey(column)) ?? order.size
    columns.sort((first, second) => position(first) - position(second))
  }
  return columns
})
const initialSorters = computed(() => options.value?.sorters ?? (metadata.defaultSorters.value.length
  ? metadata.defaultSorters.value
  : props.sorters))
const savedSorters = computed(() => state.value?.sorters)
const sorters = computed(() => (savedSorters.value ?? initialSorters.value)
  .filter(sorter => baseColumns.value.some(column => column.sortProperty === sorter.path)))
const columns = computed<Ui5TableColumnDefinition[]>(() => baseColumns.value.map(column => reactive(column)))
const orderBy = computed(() => sorters.value.map(sorter => `${sorter.path} ${sorter.descending ? 'desc' : 'asc'}`).join(',') || undefined)
const rowMode = computed<Ui5TableRowMode>(() => {
  const count = Number.isFinite(props.maxVisibleRows) ? Math.max(1, Math.floor(props.maxVisibleRows)) : 10
  const total = binding.value ? binding.value.length.value ?? count : rows.value?.length ?? 0
  return { type: 'Fixed', rowCount: Math.min(count, Math.max(1, total)) }
})

watch([() => props.model, () => props.odataPath, () => props.filter, orderBy, retry, metadata.loading], ([model, path, filter, order, , loading], _, onCleanup) => {
  binding.value = undefined
  if (!model || !path || loading)
    return
  grid.value?.clearSelection()
  grid.value?.setFirstVisibleRow(0)
  const list = model.bindList(path, {
    $count: model.version === '4.0' ? true : undefined,
    countMode: model.version === '2.0' ? 'Inline' : undefined,
    $$countOnce: true,
    $filter: filter,
    $orderby: order,
  })
  binding.value = list
  onCleanup(() => list.destroy())
}, { immediate: true })

watch([grid, columns, sorters], ([table, columns, sorters]) => {
  for (const column of columns) {
    const sorter = sorters.find(item => item.path === column.sortProperty)
    column.sorted = Boolean(sorter)
    column.sortOrder = sorter ? (sorter.descending ? 'Descending' : 'Ascending') : 'None'
  }
  if (!binding.value)
    table?.getBinding('rows')?.sort?.([...sorters])
}, { flush: 'post' })

watch([rows, orderBy], () => {
  if (!binding.value) {
    grid.value?.clearSelection()
    grid.value?.setFirstVisibleRow(0)
  }
})

function onSort(event: { column?: Ui5TableColumnDefinition, sortOrder: Ui5TableSortOrder, columnAdded: boolean, defaultPrevented: boolean, preventDefault: () => void }) {
  if (event.defaultPrevented || !event.column?.sortProperty)
    return
  event.preventDefault()
  emit('update:state', { ...state.value, sorters: applyUi5DataTableSort(sorters.value, event.column.sortProperty, event.sortOrder, event.columnAdded) })
}

function updateColumn(column: Ui5TableColumnDefinition, changes: Pick<Ui5TableColumnDefinition, 'width' | 'visible'>) {
  const key = columnKey(column)
  const current = savedColumns.value
  const columnPreferences = current && Object.hasOwn(current, key) ? current[key] : undefined
  const columns = { ...current, [key]: { ...columnPreferences, ...changes } }
  emit('update:state', { ...state.value, columns })
}

function onColumnMove(event: Ui5TableColumnMoveEvent) {
  if (event.defaultPrevented)
    return
  const key = columnKey(event.column)
  const columnOrder = columns.value.map(columnKey).filter(column => column !== key)
  columnOrder.splice(event.newPos, 0, key)
  emit('update:state', { ...state.value, columnOrder })
}
</script>

<template>
  <div v-if="binding?.error.value" class="ui5-data-table-section-load-error" role="alert">
    {{ messages.sectionRowsError }}
    <Ui5Button :text="retryMessages.retry" type="Transparent" @press="retry++" />
  </div>
  <Ui5GridTable
    ref="grid"
    v-bind="{ ...$attrs, ...options?.gridProps, ...(state?.fixedColumnCount === undefined ? {} : { fixedColumnCount: state.fixedColumnCount }) }"
    class="ui5-data-table-section-grid"
    :aria-labelled-by="[labelledBy, ...options?.gridProps?.ariaLabelledBy ?? []]"
    :rows="rows"
    :binding="binding"
    :show-no-data="options?.gridProps?.showNoData ?? (!binding || (binding.isLengthFinal() && !binding.error.value))"
    :threshold="options?.gridProps?.threshold ?? 0"
    :column-definitions="columns"
    :horizontal-scroll-offset="independentLayout ? undefined : horizontalScrollOffset"
    :selection-header-only="options?.gridProps?.selectionHeaderOnly ?? true"
    :select-all-requires-final-count="options?.gridProps?.selectAllRequiresFinalCount ?? true"
    :row-mode="options?.gridProps?.rowMode ?? rowMode"
    :row-navigation="options?.gridProps?.rowNavigation ?? 'Scroll'"
    @sort="onSort"
    @column-resize="!$event.defaultPrevented && updateColumn($event.column, { width: $event.width })"
    @column-move="onColumnMove"
    @column-visibility="!$event.defaultPrevented && updateColumn($event.column, { visible: $event.newVisible })"
    @update:fixed-column-count="emit('update:state', { ...state, fixedColumnCount: $event })"
    @update:horizontal-scroll-offset="emit('update:horizontalScrollOffset', $event)"
  >
    <template v-for="(_, name) in $slots" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Ui5GridTable>
</template>

<style scoped>
.ui5-data-table-section-load-error {
  padding-inline: 1rem;
  color: var(--sapNegativeTextColor);
}

.ui5-data-table-section-grid.sapUiTableCHdr :deep(.ui5-grid-table-row-header-cell)::after {
  content: none;
}
</style>
