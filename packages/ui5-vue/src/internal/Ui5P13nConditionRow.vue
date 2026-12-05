<script setup lang="ts">
import type { Ui5P13nCondition } from '../ui5P13n'
import Ui5Button from '../Ui5Button.vue'
import Ui5CheckBox from '../Ui5CheckBox.vue'
import Ui5Input from '../Ui5Input.vue'
import { ui5P13nConditionValueCount, ui5P13nGroupOperations } from '../ui5P13n'
import { useUi5P13nMessages } from '../ui5P13nMessages'
import Ui5Select from '../Ui5Select.vue'

interface Item { key: string, text: string }
defineProps<{
  condition: Ui5P13nCondition
  fields: Item[]
  operations: Item[]
  values?: Item[]
  showAddButton: boolean
  addEnabled: boolean
  removeEnabled: boolean
  invalid: boolean
}>()
const emit = defineEmits<{ change: [condition: Partial<Ui5P13nCondition>], add: [], remove: [] }>()
const messages = useUi5P13nMessages()
</script>

<template>
  <div class="ui5-p13n-condition-row">
    <Ui5Select
      :model-value="condition.keyField"
      :items="fields"
      :aria-label="messages.field"
      :force-selection="false"
      @update:model-value="emit('change', { keyField: $event, value1: undefined, value2: undefined })"
    />
    <Ui5Select
      :model-value="condition.operation"
      :items="operations"
      aria-label="Conditions operator"
      @update:model-value="emit('change', { operation: $event })"
    />
    <template v-for="position in ui5P13nConditionValueCount(condition.operation)" :key="position">
      <Ui5Select
        v-if="values?.length"
        :model-value="String((position === 1 ? condition.value1 : condition.value2) ?? '')"
        :items="values"
        :aria-label="position === 1 ? 'Conditions value' : 'Upper value'"
        :force-selection="false"
        @update:model-value="emit('change', position === 1 ? { value1: $event } : { value2: $event })"
      />
      <Ui5Input
        v-else
        :model-value="String((position === 1 ? condition.value1 : condition.value2) ?? '')"
        :aria-label="position === 1 ? 'Conditions value' : 'Upper value'"
        @update:model-value="emit('change', position === 1 ? { value1: $event } : { value2: $event })"
      />
    </template>
    <Ui5CheckBox
      v-if="ui5P13nGroupOperations.includes(condition.operation)"
      text="Show Field as Column"
      :selected="condition.showIfGrouped ?? true"
      @update:selected="emit('change', { showIfGrouped: $event })"
    />
    <Ui5Button v-if="showAddButton" icon="sap-icon://add" tooltip="Add Condition" :enabled="addEnabled" type="Transparent" @press="emit('add')" />
    <Ui5Button icon="sap-icon://less" tooltip="Remove Condition" :enabled="removeEnabled" type="Transparent" @press="emit('remove')" />
    <div v-if="invalid" role="alert" class="ui5-p13n-condition-error">
      Enter a valid value
    </div>
  </div>
</template>

<style scoped>
.ui5-p13n-condition-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.25rem;
}

.ui5-p13n-condition-error {
  flex-basis: 100%;
  color: var(--sapNegativeTextColor, #a30);
}
</style>
