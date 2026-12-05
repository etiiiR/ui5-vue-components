<script setup lang="ts">
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, provide, ref, useId } from 'vue'
import { ui5FCardContextKey } from './ui5FCard'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'

/**
 * sap.f.Card (SAPUI5 1.153): a region with the `header` slot (Ui5FCardHeader / Ui5FCardNumericHeader) and the `content`
 * (default slot), labelled by the header title, with the hidden "Card" / "Card Content" texts of the renderer.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  width?: string
  height?: string
}>(), { id: undefined, width: '100%', height: 'auto' })
const messages = useUi5Messages(ui5StandaloneMessages)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-f-card-${generatedId}`)
const headerId = ref('')
provide(ui5FCardContextKey, { cardId: controlId, headerId })
</script>

<template>
  <div
    :id="controlId"
    v-bind="$attrs"
    role="region"
    :aria-labelledby="headerId ? `${headerId}-title` : undefined"
    :aria-describedby="`${controlId}-describedByCardTypeText`"
    class="sapFCard"
    :style="{ width, height: height === 'auto' ? undefined : height }"
  >
    <slot name="header" />
    <div v-if="$slots.default" :id="`${controlId}-contentSection`" role="group" :aria-labelledby="`${controlId}-ariaContentText`" class="sapFCardContent">
      <slot />
    </div>
    <span :id="`${controlId}-ariaText`" aria-hidden="true" class="sapUiInvisibleText">{{ messages.cardRole }}</span>
    <span v-if="$slots.default" :id="`${controlId}-ariaContentText`" aria-hidden="true" class="sapUiInvisibleText">{{ messages.cardContentRole }}</span>
    <span :id="`${controlId}-describedByCardTypeText`" aria-hidden="true" class="sapUiInvisibleText">{{ messages.cardRole }}</span>
  </div>
</template>
