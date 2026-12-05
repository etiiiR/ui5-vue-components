<script setup lang="ts">
import type { Ui5TokenizerToken } from './ui5Tokenizer'
import { computed, nextTick, onMounted, onUpdated, ref, useAttrs, useId } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5Tokenizer from './Ui5Tokenizer.vue'

/**
 * sap.m.OverflowToolbarTokenizer (SAPUI5 1.153, OverflowToolbarTokenizerRenderer): a Tokenizer for an OverflowToolbar.
 * In the bar (renderMode Narrow) the root `sapMOverflowToolbarTokenizer` has the `width`, an optional `labelText` Label and the
 * `{id}-inner` tokenizer at `calc(100% - <label width>px)`. With a `width` it hides the tokens that do not fit behind its
 * "n more" indicator (Narrow); without one it shows all tokens (an auto-width Narrow tokenizer would shrink itself). In the toolbar's overflow area (renderMode Overflow) the root becomes the focusable
 * `sapMOverflowToolbarTokenizerButton`, all tokens are hidden and an n-More Button (icon slim-arrow-left, text = labelText or
 * icon-only without labelText) opens the tokens popover to the right without arrow. getOverflowToolbarConfig reports
 * `propsUnrelatedToSize: ['hiddenTokensCount']` like SAPUI5. All other props, events and slots are those of Ui5Tokenizer.
 */
defineOptions({ name: 'Ui5OverflowToolbarTokenizer', inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  tokens?: Ui5TokenizerToken[]
  inOverflow?: boolean
  /** OverflowToolbarTokenizer#width (on the root, not used in the overflow area). */
  width?: string
  /** OverflowToolbarTokenizer#labelText: a Label before the tokens; in the overflow area the n-More button text. */
  labelText?: string
}>(), { id: undefined, tokens: () => [], inOverflow: false, width: undefined, labelText: '' })
const emit = defineEmits<{ enterOverflow: [], exitOverflow: [] }>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-overflow-toolbar-tokenizer-${generatedId}`)
const overflowing = ref(false)
const collapsed = computed(() => props.inOverflow || overflowing.value)
const root = ref<HTMLElement | null>(null)
const attrs = useAttrs()
const tokenizerAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'class' && name !== 'style')))
const tokenizer = ref<{ handleNMoreIndicatorPress?: () => void } | null>(null)
/** OverflowToolbarTokenizer#_getLabelWidth: the rendered label width, subtracted from the inner tokenizer width. */
const labelWidth = ref(0)
function measureLabel() {
  const label = root.value?.querySelector<HTMLElement>(':scope > .sapMLabel')
  const width = label ? Math.round(label.getBoundingClientRect().width) : 0
  if (width !== labelWidth.value)
    labelWidth.value = width
}
onMounted(() => void nextTick(measureLabel))
onUpdated(measureLabel)
/** The n-More Button text in the overflow area: the label text; without one the button is icon-only (as in SAPUI5 1.153). */
const overflowButtonText = computed(() => props.labelText)
function onOverflowButtonPress() {
  tokenizer.value?.handleNMoreIndicatorPress?.()
}

defineExpose({
  getDomRef: () => root.value,
  getVisible: () => true,
  /** IOverflowToolbarContent: it can overflow; hiddenTokensCount changes do not change its size in the toolbar. */
  getOverflowToolbarConfig: () => ({
    canOverflow: true,
    propsUnrelatedToSize: ['hiddenTokensCount'],
    onBeforeEnterOverflow: () => {
      overflowing.value = true
      emit('enterOverflow')
    },
    onAfterExitOverflow: () => {
      overflowing.value = false
      emit('exitOverflow')
    },
  }),
})
</script>

<template>
  <div
    v-if="collapsed" :id="controlId" ref="root" v-bind="{ class: $attrs.class, style: $attrs.style }" tabindex="0"
    class="sapMOverflowToolbarTokenizerButton sapMOverflowToolbarTokenizer"
  >
    <Ui5Tokenizer
      :id="`${controlId}-inner`" ref="tokenizer" v-bind="tokenizerAttrs" :tokens="tokens" :hidden-tokens-count="tokens.length" render-mode="Overflow"
      popover-placement="HorizontalPreferredRight" :use-popover-arrow="false" style="width: 100%;"
    >
      <template #overflowIndicator>
        <Ui5Button
          :text="overflowButtonText" icon="sap-icon://slim-arrow-left" accessible-role="Link" aria-has-popup="Dialog" width="100%"
          class="sapMTokenizerIndicator sapMBarChild" @press="onOverflowButtonPress"
        />
      </template>
    </Ui5Tokenizer>
  </div>
  <div v-else :id="controlId" ref="root" v-bind="{ class: $attrs.class, style: $attrs.style }" class="sapMOverflowToolbarTokenizer" :style="width ? { width } : undefined">
    <Ui5Label v-if="labelText" :text="labelText" :tooltip="labelText" />
    <Ui5Tokenizer
      :id="`${controlId}-inner`" ref="tokenizer" v-bind="tokenizerAttrs" :tokens="tokens" :render-mode="width ? 'Narrow' : 'Loose'" max-width="none"
      :style="{ width: `calc(100% - ${labelWidth}px)` }"
    />
  </div>
</template>
