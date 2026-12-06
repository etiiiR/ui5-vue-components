<script setup lang="ts">
import type { Ui5NumericFieldEvents } from './internal/useUi5NumericField'
import type { Ui5NumericInputProps } from './ui5NumericInput'
import { getCurrentInstance } from 'vue'
import { ui5NumericFieldDefaults, useUi5NumericField } from './internal/useUi5NumericField'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5NumericInputMetadata } from './ui5NumericInputMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5NumericInputProps>(), { ...ui5NumericFieldDefaults, value: undefined })
const emit = defineEmits<Ui5NumericFieldEvents>()
const { api, NumericField } = useUi5NumericField(props, emit, 'numeric')

defineExpose(withUi5ControlBase(api, ui5NumericInputMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <NumericField />
</template>
