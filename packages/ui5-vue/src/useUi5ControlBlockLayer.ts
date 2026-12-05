import type { Ref } from 'vue'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, nextTick, shallowRef, watch } from 'vue'
import { getUi5MessageViewMessage } from './ui5MessageViewMessages'

/** Control/BlockLayerUtils focus and event routing, owned by the Vue control. */
export function useUi5ControlBlockLayer(root: Ref<HTMLElement | null>, busy: Ref<boolean>, blocked: () => boolean, enabled: () => boolean) {
  const beforeBlock = shallowRef<HTMLElement | null>(null)
  const afterBlock = shallowRef<HTMLElement | null>(null)
  const locale = useUi5LocaleLanguage()
  // These two entries originate in sap.ui.core's pinned resource bundle.
  const busyTitle = computed(() => getUi5MessageViewMessage(locale.value, 'BUSY_TEXT'))
  const busyValueText = computed(() => getUi5MessageViewMessage(locale.value, 'BUSY_VALUE_TEXT'))
  let ignoreBlockFocus = false
  let focusBeforeBusy: HTMLElement | null = null
  let wasBusy = false
  const redirectBlockFocus = () => {
    if (!ignoreBlockFocus)
      root.value?.querySelector<HTMLElement>('.sapUiBlockLayer')?.focus()
  }
  const suppress = (event: Event) => {
    if (!enabled() || (!busy.value && !blocked()))
      return
    if (event.type === 'focusin' && event.target instanceof Element && event.target.classList.contains('sapUiBlockLayerTabbable')) {
      redirectBlockFocus()
      event.stopImmediatePropagation()
      return
    }
    const onLayer = event.target instanceof Element && event.target.classList.contains('sapUiBlockLayer')
    if (onLayer && event instanceof KeyboardEvent && event.type === 'keydown' && event.key === 'Tab') {
      const sentinel = event.shiftKey ? beforeBlock.value : afterBlock.value
      if (sentinel) {
        sentinel.tabIndex = -1
        ignoreBlockFocus = true
        sentinel.focus()
        ignoreBlockFocus = false
        sentinel.tabIndex = 0
      }
      event.stopImmediatePropagation()
      return
    }
    if (onLayer && ['mousedown', 'touchstart'].includes(event.type)) {
      event.stopImmediatePropagation()
      return
    }
    if (event instanceof KeyboardEvent && event.type === 'keydown' && ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))
      return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  const captureHandlers = Object.fromEntries(['Focusin', 'Focusout', 'Keydown', 'Keypress', 'Keyup', 'Mousedown', 'Mouseup', 'Touchstart', 'Touchmove', 'Touchend', 'Click'].map(name => [`on${name}Capture`, suppress]))
  // Only controls that own the block layer get the capture listeners. A capture invoker stamps the event for Vue, which then
  // skips the control's own bubbling handlers when they were attached in the same millisecond.
  const blockedEvents = computed(() => enabled() ? captureHandlers : {})
  watch([busy, root], async ([currentBusy, element]) => {
    if (!enabled() || typeof document === 'undefined')
      return
    const restore = !currentBusy && document.activeElement?.id === `${element?.id}-busyIndicator`
    if (currentBusy && !wasBusy)
      focusBeforeBusy = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
    wasBusy = currentBusy
    await nextTick()
    if (currentBusy && busy.value) {
      await nextTick()
      element?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')?.focus()
    }
    else if (restore && focusBeforeBusy?.isConnected) {
      focusBeforeBusy.focus()
    }
  }, { flush: 'pre', immediate: true })
  const setBeforeBlock = (element: unknown) => {
    beforeBlock.value = element instanceof HTMLElement ? element : null
  }
  const setAfterBlock = (element: unknown) => {
    afterBlock.value = element instanceof HTMLElement ? element : null
  }
  return { setBeforeBlock, setAfterBlock, redirectBlockFocus, blockedEvents, busyTitle, busyValueText }
}
