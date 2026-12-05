<script setup lang="ts">
import type { Ui5SearchManagerBridge, Ui5SearchManagerLiveChangeEvent, Ui5SearchManagerProps, Ui5SearchManagerPublicApi, Ui5SearchManagerSearchEvent, Ui5SearchManagerSuggestEvent } from './ui5SearchManager'
import { computed, useId } from 'vue'

/**
 * sap.f.SearchManager (SAPUI5 1.153): a data element configuring the search of the Ui5ShellBar (default slot "searchManager").
 * Its value (v-model:value), placeholder, maxLength, enabled and enableSuggestions go to the ShellBar search field; the
 * search, liveChange and suggest events of that field are relayed here with the id of the manager.
 */
const props = withDefaults(defineProps<Ui5SearchManagerProps>(), { id: undefined, value: null, placeholder: null, maxLength: 0, enabled: true, enableSuggestions: false, suggestionItems: () => [] })
const emit = defineEmits<{
  'search': [event: Ui5SearchManagerSearchEvent]
  'liveChange': [event: Ui5SearchManagerLiveChangeEvent]
  'suggest': [event: Ui5SearchManagerSuggestEvent]
  'update:value': [value: string]
}>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-search-manager-${generatedId}`)
let bridge: Ui5SearchManagerBridge | null = null

defineExpose({
  getId: () => controlId.value,
  suggest: (show?: boolean) => bridge?.suggest(show),
  /** Internal: the ShellBar registers its managed search here. */
  _register: (value: Ui5SearchManagerBridge | null) => {
    bridge = value
  },
  /** Internal: the ShellBar relays the events of its search field here (SearchManager#_onSearch / #_onLiveChange / #_onSuggest). */
  _fire: (name: 'search' | 'liveChange' | 'suggest', parameters: Record<string, unknown>) => {
    const payload = { ...parameters, id: controlId.value }
    if (name === 'liveChange') {
      emit('update:value', String(parameters.newValue ?? ''))
      emit('liveChange', payload as unknown as Ui5SearchManagerLiveChangeEvent)
    }
    else if (name === 'search') {
      emit('search', payload as unknown as Ui5SearchManagerSearchEvent)
    }
    else {
      emit('suggest', payload as unknown as Ui5SearchManagerSuggestEvent)
    }
  },
} satisfies Ui5SearchManagerPublicApi & Record<string, unknown>)
</script>

<template>
  <template v-if="false" />
</template>
