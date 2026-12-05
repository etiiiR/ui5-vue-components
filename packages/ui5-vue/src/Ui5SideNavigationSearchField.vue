<script setup lang="ts">
import type { Ui5SearchFieldProps, Ui5SearchFieldSearchEvent } from './ui5SearchField'
import { computed, useId, useTemplateRef } from 'vue'
import Ui5SearchField from './Ui5SearchField.vue'
import { getUi5TntMessage } from './ui5TntMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SearchFieldProps>(), {
  enabled: true,
  visible: true,
  showMagnifier: true,
  showRefreshButton: false,
  showSearchButton: true,
  enableSuggestions: false,
  selectOnFocus: true,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'search': [event: Ui5SearchFieldSearchEvent]
  'change': [event: { value: string }]
  'liveChange': [event: { newValue: string }]
  'suggest': [event: { suggestValue: string }]
}>()

const generatedId = useId()
const id = computed(() => props.id || `ui5-side-navigation-search-${generatedId}`)
const labelId = computed(() => `${id.value}-navigation-label`)
const descriptionId = computed(() => `${id.value}-navigation-description`)
const search = useTemplateRef('search')
defineExpose({
  getId: () => id.value,
  getSearchField: () => search.value,
  getFocusDomRef: () => search.value?.getFocusDomRef() ?? null,
  focus: (options?: FocusOptions) => search.value?.focus(options),
})
</script>

<template>
  <span v-if="!ariaLabelledBy?.length" :id="labelId" class="sapUiInvisibleText">{{ getUi5TntMessage('SIDE_NAVIGATION_SEARCH_LABEL') }}</span>
  <span v-if="!ariaDescribedBy?.length" :id="descriptionId" class="sapUiInvisibleText">{{ getUi5TntMessage('SIDE_NAVIGATION_SEARCH_DESCRIPTION') }}</span>
  <Ui5SearchField
    v-bind="{ ...$attrs, ...props }"
    :id="id"
    ref="search"
    :placeholder="placeholder || getUi5TntMessage('SIDE_NAVIGATION_SEARCH_PLACEHOLDER')"
    :aria-labelled-by="ariaLabelledBy?.length ? ariaLabelledBy : labelId"
    :aria-described-by="ariaDescribedBy?.length ? ariaDescribedBy : descriptionId"
    @update:model-value="emit('update:modelValue', $event)"
    @update:value="emit('update:value', $event)"
    @search="emit('search', $event)"
    @change="emit('change', $event)"
    @live-change="emit('liveChange', $event)"
    @suggest="emit('suggest', $event)"
  />
</template>

<style scoped>
.sapUiInvisibleText {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
