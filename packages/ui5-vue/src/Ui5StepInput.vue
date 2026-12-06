<script setup lang="ts">
import type { Ui5NumericFieldEvents } from './internal/useUi5NumericField'
import type { Ui5StepInputProps } from './ui5StepInput'
import { getCurrentInstance } from 'vue'
import { ui5NumericFieldDefaults, useUi5NumericField } from './internal/useUi5NumericField'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5StepInputMetadata } from './ui5StepInput'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5StepInputProps>(), ui5NumericFieldDefaults)
const emit = defineEmits<Ui5NumericFieldEvents>()
const { api, NumericField } = useUi5NumericField(props, emit, 'step')

defineExpose(withUi5ControlBase(api, ui5StepInputMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <NumericField />
</template>
