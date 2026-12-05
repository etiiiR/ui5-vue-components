<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { Ui5MdcFieldBaseProps, Ui5MdcFieldCondition } from './ui5MdcField'
import { computed } from 'vue'
import Ui5MdcField from './Ui5MdcField.vue'

const props = defineProps<Ui5MdcFieldBaseProps & {
  field: ODataControlDescriptor
  operator?: string
  display?: boolean
}>()
const emit = defineEmits<{ valueHelpRequest: [field: ODataControlDescriptor] }>()
const condition = defineModel<Ui5MdcFieldCondition | undefined>()
const field = computed(() => ({ ...props.field, required: false, readonly: props.readonly }))
function update(value: unknown) {
  condition.value = value === undefined
    ? undefined
    : { operator: condition.value?.operator ?? props.operator ?? 'EQ', values: [value, ...(condition.value?.values.slice(1) ?? [])] }
}
</script>

<template>
  <Ui5MdcField
    :field="field"
    :model-value="condition?.values[0]"
    :display="display"
    @update:model-value="update"
    @value-help-request="emit('valueHelpRequest', $event)"
  >
    <template v-if="$slots.default" #default="scope">
      <slot v-bind="scope" :condition="condition" :set-condition="(next: Ui5MdcFieldCondition | undefined) => condition = next" />
    </template>
    <template v-if="$slots.edit" #edit="scope">
      <slot name="edit" v-bind="scope" :condition="condition" />
    </template>
    <template v-if="$slots.display" #display="scope">
      <slot name="display" v-bind="scope" :condition="condition" />
    </template>
    <template v-if="$slots.valueHelp" #valueHelp="scope">
      <slot name="valueHelp" v-bind="scope" :condition="condition" />
    </template>
  </Ui5MdcField>
</template>
