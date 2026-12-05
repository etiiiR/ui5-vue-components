<script setup lang="ts">
import type { ODataEntity } from '@ui5-vue/odata/model'
import type { Ui5GridTablePublicApi } from './ui5GridTable'
import type { Ui5TableColumnDefinition, Ui5TableRowMode } from './ui5Table'
import type { Ui5TreeTableKey, Ui5TreeTableSource, Ui5TreeTableToggleEvent } from './ui5TreeTable'
import { computed, useTemplateRef } from 'vue'
import Ui5TreeTablePaging from './internal/Ui5TreeTablePaging.vue'
import Ui5GridTable from './Ui5GridTable.vue'
import { ui5TreeTableNodes } from './ui5TreeTable'
import { useUi5TreeTable } from './useUi5TreeTable'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  rows?: readonly ODataEntity[]
  source?: Ui5TreeTableSource
  rowKey?: string
  arrayNames?: readonly string[]
  numberOfExpandedLevels?: number
  collapseRecursive?: boolean
  columnDefinitions?: Ui5TableColumnDefinition[]
  rowMode?: Ui5TableRowMode
  ariaLabelledBy?: string[]
}>(), {
  rows: () => [],
  rowKey: 'id',
  arrayNames: () => ['children'],
  numberOfExpandedLevels: 0,
  collapseRecursive: true,
  columnDefinitions: () => [],
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{
  toggleOpenState: [event: Ui5TreeTableToggleEvent]
  loadError: [event: { key?: Ui5TreeTableKey, error: unknown }]
}>()

const grid = useTemplateRef<Ui5GridTablePublicApi>('grid')
const tree = useUi5TreeTable({
  nodes: () => ui5TreeTableNodes(props.rows, props.rowKey, props.arrayNames),
  source: () => props.source,
  initialLevels: () => props.numberOfExpandedLevels,
  collapseRecursive: () => props.collapseRecursive,
  onToggle: event => emit('toggleOpenState', event),
  onError: (error, key) => emit('loadError', { error, key }),
})
const { visible, requests, rowState } = tree
const visibleRows = computed(() => visible.value.map(entry => entry.node.row))
const rootPending = computed(() => requests.has(undefined))
const labelProperty = computed(() => props.columnDefinitions[0]?.property ?? props.rowKey)

function toggleOpenState(index: number) {
  return tree.toggle(index)
}

defineExpose({
  getGridTable: () => grid.value,
  getNodeByIndex: (index: number) => visible.value[index]?.node,
  isExpanded: (index: number) => rowState(index)?.expanded === true,
  expand: (indices: number | readonly number[]) => tree.setRowsExpanded(indices, true),
  collapse: (indices: number | readonly number[]) => tree.setRowsExpanded(indices, false),
  toggleOpenState,
  expandToLevel: tree.expandToLevel,
  collapseAll: tree.collapseAll,
})
</script>

<template>
  <Ui5GridTable
    ref="grid"
    v-bind="$attrs"
    :rows="visibleRows"
    :tree-row-state="rowState"
    :aria-labelled-by="ariaLabelledBy"
    :column-definitions="columnDefinitions"
    :row-mode="rowMode"
    :busy="rootPending"
  >
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Ui5GridTable>
  <Ui5TreeTablePaging :tree="tree" :label-property="labelProperty" />
</template>
