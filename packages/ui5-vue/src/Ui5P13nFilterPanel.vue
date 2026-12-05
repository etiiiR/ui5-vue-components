<script setup lang="ts">
import type { Ui5P13nCondition, Ui5P13nConditionChange, Ui5P13nConditionField } from './ui5P13n'
import { computed, useTemplateRef } from 'vue'
import { ui5P13nFilterOperations } from './ui5P13n'
import Ui5P13nConditionPanel from './Ui5P13nConditionPanel.vue'
import Ui5Panel from './Ui5Panel.vue'

const props = defineProps<{
  items?: Ui5P13nConditionField[]
  maxIncludes?: number | string
  maxExcludes?: number | string
  enableEmptyOperations?: boolean
}>()
const emit = defineEmits<{
  addFilterItem: [event: Ui5P13nConditionChange]
  updateFilterItem: [event: Ui5P13nConditionChange]
  removeFilterItem: [event: Ui5P13nConditionChange]
}>()

const filterItems = defineModel<Ui5P13nCondition[]>('filterItems', { default: () => [] })
const includeEditor = useTemplateRef('includes')
const excludeEditor = useTemplateRef('excludes')
const includeOperations = computed(() => props.enableEmptyOperations ? ui5P13nFilterOperations : ui5P13nFilterOperations.filter(operation => operation !== 'Empty' && operation !== 'NotEmpty'))
const excludeOperations = computed(() => includeOperations.value.filter(operation => operation === 'EQ' || operation === 'BT'))
const includeRows = computed(() => filterItems.value.filter(row => !row.exclude))
const excludeRows = computed(() => filterItems.value.filter(row => row.exclude))

function updateRows(rows: Ui5P13nCondition[], exclude: boolean) {
  const replacement = rows.map(row => ({ ...row, exclude }))
  const otherRows = filterItems.value.filter(row => Boolean(row.exclude) !== exclude)
  filterItems.value = exclude ? [...otherRows, ...replacement] : [...replacement, ...otherRows]
}
function onDataChange(event: Ui5P13nConditionChange) {
  if (event.operation === 'add')
    emit('addFilterItem', event)
  else if (event.operation === 'update')
    emit('updateFilterItem', event)
  else
    emit('removeFilterItem', event)
}

defineExpose({
  getOkPayload: () => ({ filterItems: [...includeEditor.value?.getConditions() ?? [], ...excludeEditor.value?.getConditions() ?? []] }),
  getResetPayload: () => ({ filterItems: filterItems.value }),
  onBeforeNavigationFrom: () => {
    const includeValid = includeEditor.value?.validateConditions() ?? true
    const excludeValid = excludeEditor.value?.validateConditions() ?? true
    return includeValid && excludeValid
  },
  onAfterNavigationFrom: () => {
    filterItems.value = [...includeEditor.value?.getConditions() ?? [], ...excludeEditor.value?.getConditions() ?? []]
  },
})
</script>

<template>
  <div>
    <slot name="messageStrip" />
    <Ui5Panel header-text="Include" expandable expanded>
      <Ui5P13nConditionPanel
        ref="includes"
        :conditions="includeRows"
        :items="items"
        :operations="includeOperations"
        :max-conditions="maxIncludes"
        :always-show-add-icon="false"
        @update:conditions="updateRows($event, false)"
        @data-change="onDataChange"
      />
    </Ui5Panel>
    <Ui5Panel header-text="Exclude" expandable :expanded="false">
      <Ui5P13nConditionPanel
        ref="excludes"
        :conditions="excludeRows"
        :items="items"
        :operations="excludeOperations"
        :max-conditions="maxExcludes"
        :always-show-add-icon="false"
        exclude
        @update:conditions="updateRows($event, true)"
        @data-change="onDataChange"
      />
    </Ui5Panel>
  </div>
</template>
