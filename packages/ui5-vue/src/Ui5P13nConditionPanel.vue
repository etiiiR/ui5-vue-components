<script setup lang="ts">
import type { Ui5P13nCondition, Ui5P13nConditionChange, Ui5P13nConditionField } from './ui5P13n'
import { computed, ref, useId, watch } from 'vue'
import Ui5P13nConditionRow from './internal/Ui5P13nConditionRow.vue'
import Ui5Button from './Ui5Button.vue'
import { ui5P13nConditionOperations, ui5P13nFilterOperations, validateUi5P13nCondition } from './ui5P13n'

const props = withDefaults(defineProps<{
  items?: Ui5P13nConditionField[]
  operations?: readonly string[]
  maxConditions?: number | string
  exclude?: boolean
  autoAddNewRow?: boolean
  disableFirstRemoveIcon?: boolean
  alwaysShowAddIcon?: boolean
}>(), {
  items: () => [],
  operations: () => ui5P13nFilterOperations,
  maxConditions: -1,
  alwaysShowAddIcon: true,
})

const emit = defineEmits<{ dataChange: [event: Ui5P13nConditionChange] }>()
const conditions = defineModel<Ui5P13nCondition[]>('conditions', { default: () => [] })
const id = useId()
const validationVisible = ref(false)
let sequence = 0
const addEnabled = computed(() => Number(props.maxConditions) < 0 || conditions.value.length < Number(props.maxConditions))
const fields = computed(() => props.items.map(field => ({ key: field.columnKey, text: field.text ?? field.columnKey })))
const isValid = (condition: Ui5P13nCondition) => validateUi5P13nCondition(condition, props.items, props.operations)
const getField = (key: string) => props.items.find(field => field.columnKey === key)
const operationsFor = (key: string) => getField(key)?.operations ?? props.operations
const valueItems = (key: string) => getField(key)?.values?.map(value => ({ key: String(value), text: String(value) }))
const operationItems = (key: string) => operationsFor(key).map(operation => ({ key: operation, text: ui5P13nConditionOperations[operation] ?? operation }))

function add(index: number) {
  if (!addEnabled.value)
    return
  const keyField = props.items.find(field => field.isDefault)?.columnKey ?? ''
  const condition: Ui5P13nCondition = {
    key: `${id}-condition-${++sequence}`,
    keyField,
    operation: operationsFor(keyField)[0] ?? '',
    exclude: props.exclude,
    showIfGrouped: true,
  }
  conditions.value = [...conditions.value.slice(0, index), condition, ...conditions.value.slice(index)]
  emit('dataChange', { operation: 'add', key: condition.key, index, condition })
}

watch(() => props.autoAddNewRow, (enabled) => {
  if (enabled && !conditions.value.length)
    add(0)
}, { immediate: true })

function update(index: number, changes: Partial<Ui5P13nCondition>) {
  const current = conditions.value[index]
  if (!current)
    return
  const condition = { ...current, ...changes }
  if (!operationsFor(condition.keyField).includes(condition.operation))
    condition.operation = operationsFor(condition.keyField)[0] ?? ''
  conditions.value = conditions.value.map((row, i) => i === index ? condition : row)
  emit('dataChange', { operation: 'update', key: condition.key, index, condition })
}

function remove(index: number) {
  const condition = conditions.value[index]
  if (!condition)
    return
  conditions.value = conditions.value.filter((_, i) => i !== index)
  emit('dataChange', { operation: 'remove', key: condition.key, index, condition })
}

function validateConditions() {
  validationVisible.value = true
  return conditions.value.every(isValid)
}

defineExpose({
  getConditions: () => conditions.value.filter(isValid),
  getOkPayload: () => conditions.value.filter(isValid),
  getResetPayload: () => conditions.value,
  validateConditions,
  onBeforeNavigationFrom: validateConditions,
  removeInvalidConditions: () => { conditions.value = conditions.value.filter(isValid) },
  removeValidationErrors: () => { validationVisible.value = false },
})
</script>

<template>
  <div class="ui5-p13n-condition-panel">
    <Ui5P13nConditionRow
      v-for="(condition, index) in conditions"
      :key="condition.key"
      :condition="condition"
      :fields="fields"
      :operations="operationItems(condition.keyField)"
      :values="valueItems(condition.keyField)"
      :add-enabled="alwaysShowAddIcon && addEnabled"
      :show-add-button="alwaysShowAddIcon"
      :remove-enabled="!disableFirstRemoveIcon || conditions.length > 1"
      :invalid="validationVisible && !isValid(condition)"
      @change="update(index, $event)"
      @add="add(index + 1)"
      @remove="remove(index)"
    />
    <Ui5Button v-if="!alwaysShowAddIcon || !conditions.length" text="Add Condition" icon="sap-icon://add" :enabled="addEnabled" type="Transparent" @press="add(conditions.length)" />
  </div>
</template>
