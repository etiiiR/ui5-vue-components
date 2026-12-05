import type { Ref } from 'vue'
import type { SideLayoutScrollOptions, SideLayoutSectionPosition } from './sideLayoutScrolling'
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { resolveActiveSection } from './sideLayoutScrolling'

export interface SideLayoutScrollSpySection {
  id: string
  element: HTMLElement | null
}

export interface SideLayoutScrollSpyOptions {
  container: Ref<HTMLElement | null>
  sections: () => readonly SideLayoutScrollSpySection[]
  offset: () => number
  smooth: () => boolean
}

// While a programmatic scroll runs the spy stays quiet, otherwise the highlight would flicker
// through every section the page scrolls past on its way to the target.
const SCROLL_IDLE_MS = 160

function prefersReducedMotion() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Tracks which section of a scroll container is being read. Scroll events are coalesced into one
 * animation frame; each frame only reads layout (no writes), and the three refs it updates are
 * shallow so consumers re-render only when a value really changes.
 */
export function useSideLayoutScrollSpy(options: SideLayoutScrollSpyOptions) {
  const activeId = shallowRef<string | null>(null)
  /** 0..1 scroll progress of the container. */
  const scrollRatio = shallowRef(0)
  const scrolled = shallowRef(false)

  let frame = 0
  let locked = false
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  function measure() {
    frame = 0
    const container = options.container.value
    if (!container)
      return
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight)
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, container.scrollTop / maxScroll)) : 0
    if (ratio !== scrollRatio.value)
      scrollRatio.value = ratio
    const isScrolled = container.scrollTop > 0
    if (isScrolled !== scrolled.value)
      scrolled.value = isScrolled
    if (locked)
      return

    const containerTop = container.getBoundingClientRect().top
    const positions: SideLayoutSectionPosition[] = []
    for (const section of options.sections()) {
      if (section.element)
        positions.push({ id: section.id, top: section.element.getBoundingClientRect().top - containerTop })
    }
    const next = resolveActiveSection(positions, {
      offset: options.offset(),
      atTop: container.scrollTop <= 0,
      atBottom: maxScroll > 0 && container.scrollTop >= maxScroll - 1,
    })
    if (next !== activeId.value)
      activeId.value = next
  }

  function schedule() {
    if (!frame)
      frame = requestAnimationFrame(measure)
  }

  // After scrolling to a section the clicked entry stays active (a section near the end of the page
  // cannot always reach the tracking line). After a reset to the top the position decides again.
  let remeasureOnUnlock = false

  function unlock() {
    clearTimeout(idleTimer)
    idleTimer = undefined
    locked = false
    if (remeasureOnUnlock) {
      remeasureOnUnlock = false
      schedule()
    }
  }

  function lock(remeasure: boolean) {
    locked = true
    remeasureOnUnlock = remeasure
    clearTimeout(idleTimer)
    idleTimer = setTimeout(unlock, SCROLL_IDLE_MS)
  }

  function onScroll() {
    if (locked) {
      // Still scrolling towards the target: keep waiting until the scroll goes idle.
      clearTimeout(idleTimer)
      idleTimer = setTimeout(unlock, SCROLL_IDLE_MS)
    }
    schedule()
  }

  function scrollContainerTo(container: HTMLElement, top: number, smooth: boolean) {
    const behavior: ScrollBehavior = smooth && options.smooth() && !prefersReducedMotion() ? 'smooth' : 'auto'
    if (typeof container.scrollTo === 'function')
      container.scrollTo({ top, behavior })
    else
      container.scrollTop = top
  }

  function scrollToSection(id: string, scrollOptions: SideLayoutScrollOptions = {}) {
    const container = options.container.value
    const element = options.sections().find(section => section.id === id)?.element
    if (!container || !element)
      return false
    const offset = options.offset()
    // One pixel past the tracking line so the section counts as active once it arrives.
    const top = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - offset + 1
    activeId.value = id
    lock(false)
    scrollContainerTo(container, Math.max(0, top), scrollOptions.smooth ?? true)
    schedule()
    return true
  }

  function scrollToTop(scrollOptions: SideLayoutScrollOptions = {}) {
    const container = options.container.value
    if (!container)
      return
    if (container.scrollTop <= 0) {
      // Already at the top (the usual case on first render): nothing to scroll, just re-evaluate.
      schedule()
      return
    }
    lock(true)
    scrollContainerTo(container, 0, scrollOptions.smooth ?? false)
    schedule()
  }

  watch(options.container, (container, _previous, onCleanup) => {
    if (!container)
      return
    container.addEventListener('scroll', onScroll, { passive: true })
    container.addEventListener('scrollend', unlock)
    let observer: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      // Content height changes (data arriving, sections toggling) move the sections around.
      observer = new ResizeObserver(schedule)
      observer.observe(container)
      if (container.firstElementChild)
        observer.observe(container.firstElementChild)
    }
    schedule()
    onCleanup(() => {
      container.removeEventListener('scroll', onScroll)
      container.removeEventListener('scrollend', unlock)
      observer?.disconnect()
    })
  }, { immediate: true, flush: 'post' })

  onBeforeUnmount(() => {
    if (frame)
      cancelAnimationFrame(frame)
    clearTimeout(idleTimer)
  })

  return { activeId, scrollRatio, scrolled, scrollToSection, scrollToTop, refresh: schedule }
}
