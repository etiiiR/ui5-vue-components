<script setup lang="ts">
import type { Ui5FioriColumn, Ui5FioriColumnLayout } from './ui5FioriFloorplans'
import { computed } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { useUi5FioriFloorplanMessages } from './ui5FioriFloorplanMessages'
import Ui5FlexibleColumnLayout from './Ui5FlexibleColumnLayout.vue'

const props = defineProps<{
  phoneBreakpoint?: number
  tabletBreakpoint?: number
  labels?: Partial<Record<Ui5FioriColumn, string>>
}>()
const layout = defineModel<Ui5FioriColumnLayout>('layout', { default: 'OneColumn' })
const focused = defineModel<Ui5FioriColumn | undefined>('column')
const messages = useUi5FioriFloorplanMessages()
const labels = computed(() => ({ begin: messages.value.listColumn, mid: messages.value.detailsColumn, end: messages.value.relatedDetailsColumn, ...props.labels }))
function selectedColumn(visible: readonly Ui5FioriColumn[]) {
  return focused.value && visible.includes(focused.value) ? focused.value : visible.at(-1)
}

const landmarks = computed(() => ({
  firstColumnLabel: labels.value.begin,
  middleColumnLabel: labels.value.mid,
  lastColumnLabel: labels.value.end,
}))
</script>

<template>
  <Ui5FlexibleColumnLayout
    v-model:layout="layout"
    class="ui5-fiori-flexible-layout"
    :phone-breakpoint="phoneBreakpoint"
    :tablet-breakpoint="tabletBreakpoint"
    :phone-column="focused"
    :landmark-info="landmarks"
  >
    <template #navigation="{ columns, visible, maxColumnsCount }">
      <slot name="navigation" :columns="columns" :visible="visible" :column="selectedColumn(visible)">
        <nav v-if="maxColumnsCount === 1 && columns.length > 1" class="ui5-fiori-flexible-layout__navigation" :aria-label="messages.pageColumns">
          <Ui5Button
            v-for="item in columns"
            :key="item"
            :text="labels[item]"
            :type="visible.includes(item) ? 'Emphasized' : 'Transparent'"
            @press="focused = item"
          />
        </nav>
      </slot>
    </template>
    <template #begin="{ visible }">
      <slot name="begin" :active="selectedColumn(visible) === 'begin'" />
    </template>
    <template #mid="{ visible }">
      <slot name="mid" :active="selectedColumn(visible) === 'mid'" />
    </template>
    <template #end="{ visible }">
      <slot name="end" :active="selectedColumn(visible) === 'end'" />
    </template>
  </Ui5FlexibleColumnLayout>
</template>

<style scoped>
.ui5-fiori-flexible-layout__navigation {
  display: flex;
  flex-wrap: wrap;
  padding: 0 0.5rem;
}
</style>
