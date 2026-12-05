<script setup lang="ts">
import type { Ui5P13nCondition, Ui5P13nConditionChange, Ui5P13nConditionField } from './ui5P13n'
import { useTemplateRef } from 'vue'
import { ui5P13nSortOperations } from './ui5P13n'
import Ui5P13nConditionPanel from './Ui5P13nConditionPanel.vue'

const props = defineProps<{ items?: Ui5P13nConditionField[], maxConditions?: number | string }>()
const emit = defineEmits<{ dataChange: [event: Ui5P13nConditionChange] }>()
const sortItems = defineModel<Ui5P13nCondition[]>('sortItems', { default: () => [] })
const editor = useTemplateRef('editor')

defineExpose({
  getOkPayload: () => ({ sortItems: editor.value?.getConditions() ?? [], selectedColumnKeys: editor.value?.getConditions().map(row => row.keyField) ?? [] }),
  getResetPayload: () => ({ sortItems: sortItems.value }),
  onBeforeNavigationFrom: () => editor.value?.validateConditions() ?? true,
  onAfterNavigationFrom: () => editor.value?.removeInvalidConditions(),
})
</script>

<template>
  <Ui5P13nConditionPanel
    ref="editor"
    v-model:conditions="sortItems"
    :items="props.items"
    :max-conditions="props.maxConditions"
    :operations="ui5P13nSortOperations"
    @data-change="emit('dataChange', $event)"
  />
</template>
