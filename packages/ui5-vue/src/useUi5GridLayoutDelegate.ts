import type { Ref } from 'vue'
import { computed, shallowRef, watch } from 'vue'

/** Supplies the responsive measurements used by SAPUI5 CSS grid layouts. */
export function useUi5GridLayoutDelegate(root: Readonly<Ref<HTMLElement | null>>) {
  const gridWidth = shallowRef(0)
  const parentWidth = shallowRef(0)
  const windowWidth = shallowRef(typeof window === 'undefined' ? 1440 : window.innerWidth)

  watch(root, (element, _, onCleanup) => {
    if (!element)
      return

    const view = element.ownerDocument.defaultView
    if (!view)
      return

    const measure = () => {
      gridWidth.value = element.offsetWidth
      parentWidth.value = element.parentElement?.offsetWidth ?? 0
      windowWidth.value = view.innerWidth
    }

    measure()
    view.addEventListener('resize', measure)
    const observer = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(measure) : undefined
    observer?.observe(element)
    if (element.parentElement)
      observer?.observe(element.parentElement)
    onCleanup(() => {
      view.removeEventListener('resize', measure)
      observer?.disconnect()
    })
  }, { flush: 'post' })

  return {
    gridWidth: computed(() => gridWidth.value),
    parentWidth: computed(() => parentWidth.value),
    windowWidth: computed(() => windowWidth.value),
  }
}
