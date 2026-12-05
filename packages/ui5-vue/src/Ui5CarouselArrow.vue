<script setup lang="ts">
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5PagingButtonTooltip } from './ui5PagingButtonLocale'

const props = defineProps<{ id: string, direction: 'previous' | 'next', boundary: boolean }>()
const emit = defineEmits<{ navigate: [] }>()
const language = useUi5LocaleLanguage()
const previous = computed(() => props.direction === 'previous')
const glyph = computed(() => sapIconRegistry[previous.value ? 'slim-arrow-left' : 'slim-arrow-right']?.content)
</script>

<template>
  <span :id="`${id}-arrow-${direction}`" class="sapMCrslArrow" :class="[previous ? 'sapMCrslPrev' : 'sapMCrslNext', { sapMCrslLeftmost: previous && boundary, sapMCrslRightmost: !previous && boundary }]" :data-slide="previous ? 'prev' : 'next'" role="presentation" aria-hidden="true" :title="getUi5PagingButtonTooltip(language, direction)" @pointerdown.prevent @click="emit('navigate')">
    <div class="sapMCrslArrowInner">
      <span :id="`${id}-arrowScroll${previous ? 'Left' : 'Right'}`" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="glyph" role="presentation" aria-hidden="true" style="font-family: SAP-icons" />
    </div>
  </span>
</template>
