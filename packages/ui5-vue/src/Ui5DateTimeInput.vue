<script setup lang="ts">
import type { Component } from 'vue'
import { computed } from 'vue'
import Ui5DatePicker from './Ui5DatePicker.vue'
import Ui5DateTimePicker from './Ui5DateTimePicker.vue'
import Ui5TimePicker from './Ui5TimePicker.vue'

/**
 * sap.m.DateTimeInput (deprecated since SAPUI5 1.32; use DatePicker, TimePicker or DateTimePicker): renders a
 * `div.sapMDTI` (width 100% unless set) around the picker of its `type` (Date, Time or DateTime). The properties
 * (value, dateValue, displayFormat, valueFormat, placeholder, enabled, editable, valueState, name, ...) go to that picker.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  type?: 'Date' | 'Time' | 'DateTime'
  /** The value in the value format. */
  value?: string
  dateValue?: Date | null
  displayFormat?: string
  valueFormat?: string
  width?: string
}>(), { type: 'Date', value: '', dateValue: null, displayFormat: '', valueFormat: '', width: '100%' })
const emit = defineEmits<{
  'update:value': [value: string]
  'update:dateValue': [value: Date | null]
  'change': [event: { value: string, valid: boolean }]
}>()

const picker = computed<Component>(() => props.type === 'Time' ? Ui5TimePicker : props.type === 'DateTime' ? Ui5DateTimePicker : Ui5DatePicker)
const pickerProps = computed(() => ({
  modelValue: props.value,
  ...(props.dateValue ? { dateValue: props.dateValue } : {}),
  ...(props.displayFormat ? { displayFormat: props.displayFormat } : {}),
  ...(props.valueFormat ? { valueFormat: props.valueFormat } : {}),
  width: '100%',
}))
</script>

<template>
  <div class="sapMDTI" :style="{ width }">
    <component
      :is="picker"
      v-bind="{ ...$attrs, ...pickerProps }"
      @update:model-value="emit('update:value', $event as string)"
      @update:date-value="emit('update:dateValue', $event as Date | null)"
      @change="emit('change', $event as { value: string, valid: boolean })"
    />
  </div>
</template>
