<script setup lang="ts">
import type { Ui5LocalBusyIndicatorProps } from './ui5LocalBusyIndicator'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getUi5MessageViewMessage } from './ui5MessageViewMessages'

const props = withDefaults(defineProps<Ui5LocalBusyIndicatorProps>(), {
  size: 'Medium',
})

// sap.ui.core BUSY_VALUE_TEXT ("Busy"), the default of the label and of the value text.
const localeLanguage = useUi5LocaleLanguage()
const busyText = computed(() => getUi5MessageViewMessage(localeLanguage.value, 'BUSY_VALUE_TEXT'))
const indicatorRef = ref<HTMLElement | null>(null)
const useSmallAutoAnimation = ref(false)
let resizeObserver: ResizeObserver | undefined
let usingWindowResize = false

const containerClasses = computed(() => ({
  sapUiLocalBusyIndicatorSizeMedium: props.size === 'Medium' || props.size === 'Small' || props.size === 'Auto',
  sapUiLocalBusyIndicatorSizeBig: props.size === 'Large',
  sapUiLocalBusyIndicatorSizeSection: props.size === 'Section',
  sapUiLocalBusyIndicatorShowContainer: props.size === 'Large' || props.size === 'Section',
}))

const animationClasses = computed(() => ({
  sapUiLocalBusyIndicatorAnimSmall: props.size === 'Small' || (props.size === 'Auto' && useSmallAutoAnimation.value),
  sapUiLocalBusyIndicatorAnimStandard: props.size !== 'Small' && !(props.size === 'Auto' && useSmallAutoAnimation.value),
}))

function updateAutoAnimationSize() {
  if (props.size !== 'Auto') {
    useSmallAutoAnimation.value = false
    return
  }

  const parentWidth = indicatorRef.value?.parentElement?.getBoundingClientRect().width ?? 0
  const animationWidth = indicatorRef.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicatorAnimation')?.getBoundingClientRect().width ?? 48
  useSmallAutoAnimation.value = parentWidth < animationWidth
}

function observeAutoAnimationSize() {
  resizeObserver?.disconnect()
  resizeObserver = undefined
  if (usingWindowResize && typeof window !== 'undefined') {
    window.removeEventListener('resize', updateAutoAnimationSize)
    usingWindowResize = false
  }
  if (props.size !== 'Auto' || !indicatorRef.value?.parentElement)
    return

  const parent = indicatorRef.value.parentElement
  updateAutoAnimationSize()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateAutoAnimationSize)
    resizeObserver.observe(parent)
  }
  else if (typeof window !== 'undefined') {
    window.addEventListener('resize', updateAutoAnimationSize)
    usingWindowResize = true
  }
}

watch(() => props.size, async () => {
  await nextTick()
  observeAutoAnimationSize()
})

onMounted(observeAutoAnimationSize)
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  if (usingWindowResize && typeof window !== 'undefined') {
    window.removeEventListener('resize', updateAutoAnimationSize)
    usingWindowResize = false
  }
})
</script>

<template>
  <div
    ref="indicatorRef"
    class="sapUiLocalBusyIndicator sapUiLocalBusyIndicatorFade"
    :class="containerClasses"
    tabindex="0"
    role="progressbar"
    :aria-label="label ?? busyText"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuetext="valueText ?? busyText"
  >
    <div class="sapUiLocalBusyIndicatorAnimation" :class="animationClasses">
      <div />
      <div />
      <div />
    </div>
    <slot />
  </div>
</template>
