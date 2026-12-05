<script setup lang="ts">
import { computed } from 'vue'
import { sapIconRegistry } from '../ui5IconRegistry'
import { getUi5LayoutMessage } from '../ui5LayoutMessages'

/** SplitterRenderer#renderBar: a separator with the decorations and the grip icon (vertical-grip / horizontal-grip). */
const props = defineProps<{ id: string, horizontal: boolean, barClass: string, tabindex?: number, title?: string }>()
const iconName = computed(() => props.horizontal ? 'vertical-grip' : 'horizontal-grip')
const glyph = computed(() => sapIconRegistry[iconName.value]?.content)
</script>

<template>
  <div :id="id" role="separator" :title="title ?? getUi5LayoutMessage('SPLITTER_MOVE')" :aria-orientation="horizontal ? 'vertical' : 'horizontal'" :tabindex="tabindex ?? 0" :class="barClass">
    <div class="sapUiLoSplitterBarDecorationBefore" />
    <div class="sapUiLoSplitterBarGrip">
      <span :data-sap-ui-icon-content="glyph" role="presentation" aria-hidden="true" :aria-label="iconName" class="sapUiLoSplitterBarGripIcon sapUiIcon sapUiIconMirrorInRTL" style="font-family: SAP-icons" />
    </div>
    <div class="sapUiLoSplitterBarDecorationAfter" />
  </div>
</template>
