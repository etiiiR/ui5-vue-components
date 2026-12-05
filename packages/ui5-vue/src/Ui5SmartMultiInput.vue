<script setup lang="ts">
import type { Ui5SmartMultiInputCreateEvent, Ui5SmartMultiInputProps, Ui5SmartMultiInputRemoveEvent, Ui5SmartMultiInputToken, Ui5SmartMultiInputTokenUpdate } from './ui5SmartMultiInput'
import type { Ui5TokenizerToken } from './ui5Tokenizer'
import { requestODataControlValueHelpPage, resolveODataControlValueHelp } from '@ui5-vue/odata/controlValueHelp'
import { computed, shallowRef, watch } from 'vue'
import Ui5MdcValueHelp from './Ui5MdcValueHelp.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5MultiInput from './Ui5MultiInput.vue'
import { useUi5SmartMultiInput } from './useUi5SmartMultiInput'

const props = withDefaults(defineProps<Ui5SmartMultiInputProps>(), {
  editable: true,
  enabled: true,
  showValueHelp: true,
  supportMultiSelect: true,
  pageSize: 100,
})
const emit = defineEmits<{
  'update:tokens': [tokens: Ui5SmartMultiInputToken[]]
  'beforeCreate': [event: Ui5SmartMultiInputCreateEvent]
  'beforeRemove': [event: Ui5SmartMultiInputRemoveEvent]
  'tokenUpdate': [event: Ui5SmartMultiInputTokenUpdate]
  'selectionFinish': [values: unknown[]]
  'error': [error: unknown]
}>()
const { model, field, tokens, editable, busy, failure, change } = useUi5SmartMultiInput(props, {
  create: event => emit('beforeCreate', event),
  remove: event => emit('beforeRemove', event),
  hydrate: value => emit('update:tokens', value),
  update: (value, change) => {
    emit('update:tokens', value)
    emit('tokenUpdate', change)
  },
  error: error => emit('error', error),
})
const open = shallowRef(false)
const title = computed(() => props.textLabel ?? field.value?.label)
const config = computed(() => field.value && resolveODataControlValueHelp(field.value))
const optionLabels = new Map<string, string>()
watch([field, () => props.context], () => open.value = false)
watch(open, (value) => {
  if (value)
    optionLabels.clear()
})
const delegate = {
  async fetchPage({ query, signal }: { query: string, signal: AbortSignal }) {
    if (!model.value || !field.value)
      return { options: [] }
    const page = await requestODataControlValueHelpPage(model.value, field.value, { query, signal, context: props.context })
    function remember(page: Awaited<ReturnType<typeof requestODataControlValueHelpPage>>): typeof page {
      if (!signal.aborted) {
        for (const item of page.options)
          optionLabels.set(item.key, item.label)
      }
      return { options: page.options, next: page.next && (async () => remember(await page.next!())) }
    }
    return remember(page)
  },
}

function deleteTokens(next: Ui5TokenizerToken[]) {
  const keep = new Set(next.map(token => token.key))
  return change([], new Set(tokens.value.map(token => token.key).filter(key => !keep.has(key))))
}

async function select(values: unknown[]) {
  const additions = values.map((value) => {
    const key = String(value)
    return { key, value, text: optionLabels.get(key) ?? key }
  })
  await change(additions, new Set())
  emit('selectionFinish', tokens.value.map(token => token.value))
}
function getTokens(): Ui5SmartMultiInputToken[] {
  return [...tokens.value]
}
defineExpose({ getTokens, getValue: () => getTokens().map(token => token.value) })
</script>

<template>
  <div class="ui5-smart-multi-input" :aria-busy="busy || undefined">
    <Ui5MultiInput
      :tokens="tokens"
      :enabled="enabled && !busy"
      :editable="editable"
      :aria-label="title"
      :show-value-help="!!config && showValueHelp && editable"
      @update:tokens="deleteTokens"
      @value-help-request="open = true"
    />
    <Ui5MdcValueHelp
      v-if="config"
      v-model:open="open"
      :title="config.labelText"
      :context="context"
      :field="field"
      :delegate="delegate"
      :multiple="supportMultiSelect"
      :selected-keys="tokens.map(token => token.key)"
      @select="select"
      @error="emit('error', $event)"
    />
    <Ui5MessageStrip v-if="failure" type="Error" :text="failure instanceof Error ? failure.message : String(failure)" show-icon />
  </div>
</template>
