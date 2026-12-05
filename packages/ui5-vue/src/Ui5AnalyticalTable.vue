<script setup lang="ts">
import type { ODataEntity } from '@ui5-vue/odata/model'
import type { ODataV2AnalyticalMetadata } from '@ui5-vue/odata/v2Analytical'
import type { Ui5AnalyticalRowDetails, Ui5AnalyticalTableColumn, Ui5AnalyticalTableProps } from './ui5AnalyticalTable'
import type { Ui5GridTablePublicApi } from './ui5GridTable'
import type { Ui5TableColumnDefinition } from './ui5Table'
import type { Ui5TreeTableKey, Ui5TreeTableToggleEvent } from './ui5TreeTable'
import { resolveODataV2AnalyticalMetadata } from '@ui5-vue/odata/v2Analytical'
import { computed, shallowRef, useSlots, useTemplateRef, watch } from 'vue'
import Ui5TreeTablePaging from './internal/Ui5TreeTablePaging.vue'
import { toGridTableColumn } from './odataTableColumns'
import { analyticalDetailsKey, analyticalRowKey, createUi5AnalyticalTableSource, Ui5AnalyticalColumn } from './ui5AnalyticalTable'
import Ui5GridTable from './Ui5GridTable.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import { useUi5TreeTable } from './useUi5TreeTable'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5AnalyticalTableProps>(), {
  pageSize: 100,
  numberOfExpandedLevels: 0,
  collapseRecursive: true,
  showGrandTotal: true,
  grandTotalLabel: 'Grand total',
})
const emit = defineEmits<{
  toggleOpenState: [event: Ui5TreeTableToggleEvent]
  loadError: [event: { key?: Ui5TreeTableKey, error: unknown }]
}>()
const grid = useTemplateRef<Ui5GridTablePublicApi>('table')
const slots = useSlots()
const metadata = shallowRef<ODataV2AnalyticalMetadata>()
const metadataError = shallowRef<unknown>()
const totalsError = shallowRef<unknown>()
const metadataLoading = shallowRef(false)
const retry = shallowRef(0)
const path = computed(() => props.entitySet && `/${props.entitySet.replace(/^\/+|\/+$/g, '')}`)
const dataPath = computed(() => props.tableBindingPath || path.value)
watch([() => props.model, path], async ([model, path], _, cleanup) => {
  let active = true
  cleanup(() => {
    active = false
  })
  metadata.value = undefined
  metadataError.value = undefined
  metadataLoading.value = Boolean(model && path)
  if (!model || !path)
    return
  try {
    const result = await resolveODataV2AnalyticalMetadata(model, path)
    if (active)
      metadata.value = result
  }
  catch (error) {
    if (active) {
      metadataError.value = error
      emit('loadError', { error })
    }
  }
  finally {
    if (active)
      metadataLoading.value = false
  }
}, { immediate: true })

const analyticalColumns = computed<Ui5AnalyticalTableColumn[]>(() => {
  const source = metadata.value
  if (!source)
    return []
  const fields = [...source.dimensions, ...source.measures].filter(field => !field.hidden)
  const options = props.columns?.map(item => item instanceof Ui5AnalyticalColumn ? item.options : item)
    ?? fields.map(field => ({ leadingProperty: field.path, summed: field.role === 'measure', showIfGrouped: true }))
  return options.flatMap((options) => {
    const field = fields.find(field => field.path === options.leadingProperty)
    return field ? [{ field, options }] : []
  })
})
const groups = computed(() => {
  const paths = props.groupLevels ?? analyticalColumns.value.filter(column => column.options.grouped).map(column => column.field.path)
  return [...new Set(paths)].flatMap((path) => {
    const field = metadata.value?.dimensions.find(field => field.path === path)
    return field ? [field] : []
  })
})
const groupedProperties = computed(() => new Set(groups.value.map(group => group.path)))
const columnDefinitions = computed<Ui5TableColumnDefinition[]>(() => {
  const columns = analyticalColumns.value.map(({ field, options }) => {
    const { leadingProperty, summed, grouped, inResult, showIfGrouped, groupHeaderFormatter, ...column } = options
    return toGridTableColumn(field, {
      ...column,
      visible: options.visible !== false && (!groupedProperties.value.has(field.path) || showIfGrouped === true),
    })
  })
  return columns.some(column => column.visible !== false) ? columns : columns.map((column, index) => ({ ...column, visible: index === 0 }))
})
const firstColumn = computed(() => columnDefinitions.value.find(column => column.visible !== false)?.property)
const source = computed(() => {
  void retry.value
  if (metadata.value && dataPath.value && analyticalColumns.value.length) {
    return createUi5AnalyticalTableSource({
      model: props.model,
      path: dataPath.value,
      groups: groups.value,
      columns: analyticalColumns.value,
      filters: props.filters,
      parameters: props.parameters,
      pageSize: props.pageSize,
    })
  }
  return undefined
})
const tree = useUi5TreeTable({
  nodes: () => [],
  source: () => source.value,
  initialLevels: () => props.numberOfExpandedLevels,
  collapseRecursive: () => props.collapseRecursive,
  onError: (error, key) => emit('loadError', { key, error }),
  onToggle: event => emit('toggleOpenState', { ...event, rowIndex: displayIndices.value.get(event.rowIndex) ?? event.rowIndex }),
})
const totals = shallowRef<ODataEntity[]>([])
watch([source, () => props.showGrandTotal], async ([source, visible], _, cleanup) => {
  const controller = new AbortController()
  cleanup(() => controller.abort())
  totals.value = []
  totalsError.value = undefined
  if (!source || !visible)
    return
  try {
    const result = await source.loadTotals(controller.signal)
    if (!controller.signal.aborted)
      totals.value = result
  }
  catch (error) {
    if (!controller.signal.aborted) {
      totalsError.value = error
      emit('loadError', { error })
    }
  }
}, { immediate: true })
const leadingTotals = computed(() => props.sumOnTop ? totals.value : [])
const trailingTotals = computed(() => props.sumOnTop ? [] : totals.value)
interface PresentedRow { row: ODataEntity, treeIndex?: number }
const presented = computed(() => {
  const rows: PresentedRow[] = leadingTotals.value.map(row => ({ row }))
  const subtotals: { level: number, row: ODataEntity }[] = []
  const measures = analyticalColumns.value.filter(column => column.field.role === 'measure' && column.options.summed)
  function flushSubtotals(level: number) {
    while (subtotals.length && subtotals.at(-1)!.level >= level)
      rows.push({ row: subtotals.pop()!.row })
  }
  tree.visible.value.forEach(({ node, level }, treeIndex) => {
    flushSubtotals(level)
    const info = details(node.row)
    const hasVisibleChildren = (tree.visible.value[treeIndex + 1]?.level ?? 0) > level
    if (!props.sumOnTop && info?.kind === 'group' && hasVisibleChildren && measures.some(({ field }) => node.row[field.path] !== undefined)) {
      const subtotal: Ui5AnalyticalRowDetails = { ...info, kind: 'subtotal' }
      subtotals.push({ level, row: { ...node.row, [analyticalDetailsKey]: subtotal, [analyticalRowKey]: `subtotal:${node.key}` } })
      const heading = { ...node.row }
      for (const { field } of measures)
        delete heading[field.path]
      rows.push({ row: heading, treeIndex })
    }
    else {
      rows.push({ row: node.row, treeIndex })
    }
  })
  flushSubtotals(0)
  rows.push(...trailingTotals.value.map(row => ({ row })))
  return rows
})
const rows = computed(() => presented.value.map(entry => entry.row))
const displayIndices = computed(() => new Map(presented.value.flatMap((entry, index) => entry.treeIndex === undefined ? [] : [[entry.treeIndex, index] as const])))
const mode = computed(() => props.rowMode && ({ ...props.rowMode, fixedTopRowCount: leadingTotals.value.length, fixedBottomRowCount: trailingTotals.value.length }))
const failure = computed(() => metadataError.value ?? totalsError.value)
const toTreeIndex = (index: number) => presented.value[index]?.treeIndex ?? -1
function rowState(index: number) {
  const data = tree.rowState(toTreeIndex(index))
  return data && { ...data, parentIndex: data.parentIndex === undefined ? undefined : displayIndices.value.get(data.parentIndex) }
}
function toggle(index: number | readonly number[], open: boolean) {
  return tree.setRowsExpanded(typeof index === 'number' ? toTreeIndex(index) : index.map(toTreeIndex), open)
}
function details(row: ODataEntity) {
  return row[analyticalDetailsKey] as Ui5AnalyticalRowDetails | undefined
}
function cellText(row: ODataEntity, path: string, value: unknown) {
  const info = details(row)
  const config = analyticalColumns.value.find(column => column.field.path === path)
  const unit = config?.field.unitPath && row[config.field.unitPath]
  const formatted = value == null ? '' : unit == null || unit === '' ? String(value) : `${String(value)} ${String(unit)}`
  if (firstColumn.value === path) {
    const measured = config?.field.role === 'measure' && formatted ? ` · ${formatted}` : ''
    if (info?.kind === 'total')
      return props.grandTotalLabel + measured
    const group = analyticalColumns.value.find(column => column.field.path === info?.groupProperty)
    const field = metadata.value?.dimensions.find(field => field.path === info?.groupProperty)
    if ((info?.kind === 'group' || info?.kind === 'subtotal') && field) {
      const groupValue = info.groupValues.at(-1)
      const label = group?.options.groupHeaderFormatter?.(groupValue, row) ?? `${field.label}: ${String(groupValue ?? '—')}`
      return (info.kind === 'subtotal' ? `Subtotal · ${label}` : label) + measured
    }
  }
  return formatted
}
defineExpose({
  getGridTable: () => grid.value,
  getAnalyticalInfo: () => metadata.value,
  getGrandTotals: (): readonly ODataEntity[] => totals.value,
  getRows: (): readonly ODataEntity[] => rows.value,
  expand: (index: number | readonly number[]) => toggle(index, true),
  collapse: (index: number | readonly number[]) => toggle(index, false),
  isExpanded: (index: number) => rowState(index)?.expanded === true,
  expandToLevel: tree.expandToLevel,
  collapseAll: tree.collapseAll,
  refresh: () => {
    retry.value++
  },
})
</script>

<template>
  <Ui5MessageStrip v-if="failure" type="Error" show-icon :text="failure instanceof Error ? failure.message : String(failure)" />
  <Ui5GridTable
    ref="table"
    v-bind="$attrs"
    :rows="rows"
    :row-key="analyticalRowKey"
    :tree-row-state="rowState"
    :summary-row="row => details(row)?.kind === 'total' || details(row)?.kind === 'subtotal'"
    :column-definitions="columnDefinitions"
    :row-mode="mode"
    :fixed-row-count="leadingTotals.length"
    :fixed-bottom-row-count="trailingTotals.length"
    :aria-labelled-by="ariaLabelledBy"
    :busy="metadataLoading || tree.requests.has(undefined)"
  >
    <template #cell="cell">
      <slot name="cell" v-bind="cell" :analytical-row="details(cell.row)">
        <span :class="{ 'ui5-analytical-table__total': details(cell.row)?.kind === 'total', 'ui5-analytical-table__group': details(cell.row)?.kind === 'group' }">
          {{ cellText(cell.row, cell.column.property, cell.value) }}
        </span>
      </slot>
    </template>
    <template v-for="name in Object.keys(slots).filter(name => name !== 'cell')" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Ui5GridTable>
  <Ui5TreeTablePaging :tree="tree" :label-property="groups[0]?.path ?? firstColumn ?? 'id'" />
</template>

<style scoped>
.ui5-analytical-table__total {
  font-weight: 700;
}
.ui5-analytical-table__group {
  font-weight: 600;
}
</style>
