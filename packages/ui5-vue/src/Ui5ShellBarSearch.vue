<script setup lang="ts">
import type { Ui5SearchFieldSearchEvent, Ui5SearchFieldSuggestionItem } from './ui5SearchField'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, nextTick, ref, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import { getUi5ShellBarMessage } from './ui5ShellBarMessages'
import { ui5ShellMessages } from './ui5ShellMessages'

/**
 * sap.f.shellBar.Search (SAPUI5 1.153, internal): the search of a ShellBar with a SearchManager. Open it shows the SearchField
 * (without its own search button), the Search button and a Cancel button; closed only the Search button. It is an
 * OverflowToolbar content (NeverOverflow open, Low closed, AlwaysOverflow closed on the phone) and is rendered between the
 * boxes of the ShellBar in the ExtraLargeDesktop range.
 */
const props = withDefaults(defineProps<{
  id?: string
  isOpen?: boolean
  phoneMode?: boolean
  fullWidth?: boolean
  openTick?: boolean
  value?: string | null
  placeholder?: string | null
  maxLength?: number
  enabled?: boolean
  enableSuggestions?: boolean
  suggestionItems?: Ui5SearchFieldSuggestionItem[]
  /** The OverflowToolbarLayoutData of the search (read by the toolbar). */
  layoutData?: unknown
}>(), { id: undefined, isOpen: false, phoneMode: false, fullWidth: false, openTick: false, value: null, placeholder: null, maxLength: 0, enabled: true, enableSuggestions: false, suggestionItems: () => [] })
const emit = defineEmits<{
  searchButtonPress: []
  cancelPress: []
  search: [event: { query: string, clearButtonPressed: boolean }]
  liveChange: [event: { newValue: string }]
  suggest: [event: { suggestValue: string }]
  escape: [event: { suggestionsOpen: boolean }]
  enterOverflow: []
  exitOverflow: []
}>()
const root = ref<HTMLElement | null>(null)
const field = ref<InstanceType<typeof Ui5SearchField> | null>(null)
const inOverflow = ref(false)
let suggestionsOpenOnKeydown = false

const messages = useUi5Messages(ui5ShellMessages)
const tooltip = computed(() => getUi5ShellBarMessage('SHELLBAR_SEARCH_TOOLTIP'))
const rootClasses = computed(() => ({ sapFShellBarSearch: props.isOpen, sapFShellBarSearchFullWidth: props.phoneMode || props.fullWidth, sapFShellBarSearchOpenTick: props.openTick }))

// Search#_shouldFocusSearch: the search field takes the focus after the user opened it.
watch(() => props.isOpen, async (open, was) => {
  if (open && !was) {
    await nextTick()
    setTimeout(() => root.value?.querySelector<HTMLInputElement>('.sapMSFI')?.focus(), 0)
  }
})

function onSearch(event: Ui5SearchFieldSearchEvent) {
  emit('search', { query: event.query, clearButtonPressed: event.clearButtonPressed })
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape')
    suggestionsOpenOnKeydown = !!root.value?.querySelector('.sapMSearchFieldSuggestionList')
}
function onKeyup(event: KeyboardEvent) {
  if (event.key === 'Escape')
    emit('escape', { suggestionsOpen: suggestionsOpenOnKeydown })
}

defineExpose({
  getDomRef: () => root.value,
  getVisible: () => true,
  suggest: (show?: boolean) => (field.value as unknown as { suggest?: (show?: boolean) => void } | null)?.suggest?.(show),
  /** IOverflowToolbarContent: it can overflow; the Search button shows its overflow style while in the menu. */
  getOverflowToolbarConfig: () => ({
    canOverflow: true,
    onBeforeEnterOverflow: () => {
      inOverflow.value = true
      emit('enterOverflow')
    },
    onAfterExitOverflow: () => {
      inOverflow.value = false
      emit('exitOverflow')
    },
  }),
})
</script>

<template>
  <div :id="id" ref="root" :class="rootClasses" @keydown="onKeydown" @keyup="onKeyup">
    <div class="sapFShellBarSearchWrap">
      <Ui5SearchField
        v-if="isOpen" ref="field" :show-search-button="false" :model-value="value ?? ''" :placeholder="placeholder" :max-length="maxLength" :enabled="enabled"
        :enable-suggestions="enableSuggestions" :suggestion-items="suggestionItems" @search="onSearch" @live-change="emit('liveChange', $event)" @suggest="emit('suggest', $event)"
      />
      <Ui5OverflowToolbarButton
        :class="{ sapFShellBarSearchOverflowToolbar: inOverflow }" :text="tooltip" icon="sap-icon://search" type="Transparent" :tooltip="tooltip"
        @press="emit('searchButtonPress')"
      />
      <Ui5Button v-if="isOpen" class="sapFShellBarSearchCancelButton" :text="messages.cancel" type="Transparent" @press="emit('cancelPress')" />
    </div>
  </div>
</template>
