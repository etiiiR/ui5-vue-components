<script setup lang="ts">
import type { Ui5DynamicPageHeaderProps } from './ui5DynamicPageParts'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, inject, useId } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { getUi5DynamicPageMessage } from './ui5DynamicPageMessages'
import { ui5DynamicPagePartsKey } from './ui5DynamicPageParts'
import Ui5ToggleButton from './Ui5ToggleButton.vue'

const props = withDefaults(defineProps<Ui5DynamicPageHeaderProps>(), { pinnable: true })
const emit = defineEmits<{ pinPress: [pinned: boolean], collapse: [] }>()
const localExpanded = defineModel<boolean>('expanded', { default: true })
const localPinned = defineModel<boolean>('pinned', { default: false })
const page = inject(ui5DynamicPagePartsKey, undefined)
const generatedId = useId()
const id = computed(() => props.id ?? page?.headerId.value ?? `ui5-dynamic-page-header-${generatedId}`)
const expanded = computed(() => page?.expanded.value ?? localExpanded.value)
const pinned = computed(() => page?.pinned.value ?? localPinned.value)
const pinnable = computed(() => props.pinnable && (page?.pinnable.value ?? true))
const collapsible = computed(() => page?.toggleEnabled.value ?? props.collapsible)
const language = useUi5LocaleLanguage()
const collapseText = computed(() => getUi5DynamicPageMessage(language.value, 'COLLAPSE_HEADER_BUTTON_TOOLTIP'))
const pinText = computed(() => getUi5DynamicPageMessage(language.value, pinned.value ? 'UNPIN_HEADER' : 'PIN_HEADER'))
const label = computed(() => props.label ?? page?.headerLabel.value
  ?? getUi5DynamicPageMessage(language.value, expanded.value ? 'EXPANDED_HEADER' : 'SNAPPED_HEADER'))

function collapse() {
  if (page) {
    page.toggle('indicator')
  }
  else {
    localPinned.value = false
    localExpanded.value = false
  }
  emit('collapse')
}

function pin() {
  const next = !pinned.value
  if (!page)
    localPinned.value = next
  emit('pinPress', next)
}
</script>

<template>
  <section
    :id="id" role="region" tabindex="-1" :aria-label="label" class="sapContrastPlus sapFDynamicPageHeader"
    :class="[
      backgroundDesign && `sapFDynamicPageHeader${backgroundDesign}`,
      { sapFDynamicPageHeaderWithContent: !!($slots.content || $slots.default), sapFDynamicPageHeaderPinnable: pinnable, sapFDynamicPageHeaderHidden: page?.headerHidden.value },
    ]"
  >
    <div v-if="$slots.content || $slots.default" v-show="!!page || expanded" class="sapFDynamicPageHeaderContent">
      <slot name="content">
        <slot />
      </slot>
    </div>
    <Ui5Button
      v-if="collapsible && expanded" :id="`${id}-collapseBtn`" class="sapFDynamicPageToggleHeaderIndicator"
      icon="sap-icon://slim-arrow-up" :tooltip="collapseText" :aria-label="collapseText"
      @press="collapse" @mouseover="page?.hoverIndicator(true)" @mouseout="page?.hoverIndicator(false)"
    />
    <Ui5ToggleButton
      v-if="pinnable" v-show="expanded" :id="`${id}-pinBtn`" class="sapFDynamicPageHeaderPinButton" :pressed="pinned"
      :icon="pinned ? 'sap-icon://pushpin-on' : 'sap-icon://pushpin-off'" :tooltip="pinText" :aria-label="pinText" :aria-controls="id"
      @press="pin"
    />
  </section>
</template>
