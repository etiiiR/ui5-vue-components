<script setup lang="ts">
import type { Ui5TableTitleProps } from './ui5TableTitle'
import { computed, ref, useId } from 'vue'
import { getUi5MessagePageMessage } from './ui5MessagePageMessages'
import { ui5TableTitleCountKind } from './ui5TableTitle'
import Ui5Title from './Ui5Title.vue'

/**
 * sap.m.table.Title (SAPUI5 1.153): a title with the row count and, when rows are selected, the selected count, for the
 * header toolbar of a table. The text of the sap.m.Title comes from the title prop or the default slot.
 */
const props = withDefaults(defineProps<Ui5TableTitleProps>(), { id: undefined, totalCount: 0, selectedCount: 0, showExtendedView: false, visible: true, title: null })
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-table-title-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const format = (value: number) => new Intl.NumberFormat(typeof document !== 'undefined' && document.documentElement.lang ? document.documentElement.lang : undefined, { useGrouping: true, maximumFractionDigits: 0 }).format(value)
const kind = computed(() => ui5TableTitleCountKind(props.totalCount, props.selectedCount))
const countText = computed(() => {
  const total = format(props.totalCount)
  const selected = format(props.selectedCount)
  switch (kind.value) {
    case 'selectedRowCount':
      return `(${getUi5MessagePageMessage(props.showExtendedView ? 'TABLETITLE_SELECTED_ROW_COUNT_EXT' : 'TABLETITLE_SELECTED_ROW_COUNT_COMP', [selected, total])})`
    case 'totalCount':
      return `(${total})`
    case 'selectedCount':
      return `(${getUi5MessagePageMessage('TABLETITLE_SELECTED_COUNT_ONLY', [selected])})`
    default:
      return ''
  }
})
const countClass = computed(() => ({ selectedRowCount: 'sapMTableTitleSelectedRowCount', totalCount: 'sapMTableTitleTotalCount', selectedCount: 'sapMTableTitleSelectedCount', none: '' })[kind.value])

defineExpose({ getId: () => controlId.value, getDomRef: () => root.value })
</script>

<template>
  <div :id="controlId" ref="root" class="sapMTableTitle" :style="visible ? undefined : { display: 'none' }">
    <slot name="title">
      <Ui5Title v-if="title" :text="title" />
    </slot>
    <span :id="`${controlId}-tableTitleContent`" class="sapMTableTitleText" :class="countClass">{{ countText }}</span>
  </div>
</template>
