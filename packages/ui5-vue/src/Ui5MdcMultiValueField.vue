<script setup lang="ts">
import type { Ui5MdcFieldBaseProps } from './ui5MdcField'
import type { Ui5TokenizerToken } from './ui5Tokenizer'
import { computed } from 'vue'
import Ui5MultiInput from './Ui5MultiInput.vue'

const props = withDefaults(defineProps<Ui5MdcFieldBaseProps & {
  label?: string
  valueHelp?: boolean
  maxTokens?: number
}>(), { valueHelp: undefined })
const emit = defineEmits<{ valueHelpRequest: [] }>()
const tokens = defineModel<Ui5TokenizerToken[]>({ required: true })
const showValueHelp = computed(() => (props.valueHelp ?? !!props.field?.valueList) && !props.readonly)
function update(next: Ui5TokenizerToken[]) {
  if (!props.readonly)
    tokens.value = next
}
</script>

<template>
  <slot :tokens="tokens" :field="field" :update="update">
    <Ui5MultiInput
      v-model:tokens="tokens"
      :aria-label="label ?? field?.label"
      :editable="!readonly"
      :show-value-help="showValueHelp"
      :max-tokens="maxTokens"
      @value-help-request="emit('valueHelpRequest')"
    />
  </slot>
  <slot name="valueHelp" :tokens="tokens" :field="field" :update="update" />
</template>
