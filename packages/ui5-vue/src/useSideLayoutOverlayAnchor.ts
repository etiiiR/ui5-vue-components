import type { Ref } from 'vue'
import type { SideLayoutOverlayAnchorTarget, SideLayoutOverlayFrame } from './sideLayoutOverlay'
import { onBeforeUnmount, watch } from 'vue'
import { resolveAnchorInsets } from './sideLayoutOverlay'

export interface SideLayoutOverlayAnchorOptions {
  container: Ref<HTMLElement | null>
  start: () => SideLayoutOverlayAnchorTarget | undefined
  end: () => SideLayoutOverlayAnchorTarget | undefined
  fixed: () => boolean
}

// A selector may point at something that renders a moment later (a sibling that is still mounting).
const MAX_RESOLVE_RETRIES = 20

type Resolved = HTMLElement | 'viewport' | 'parent' | null | undefined

function resolve(target: SideLayoutOverlayAnchorTarget | undefined): Resolved {
  if (target === undefined || target === 'parent' || target === 'viewport')
    return target
  if (typeof target === 'string')
    return document.querySelector<HTMLElement>(target)
  return target
}

/** The box the absolutely positioned container is measured against. */
function frameOf(container: HTMLElement, fixed: boolean): SideLayoutOverlayFrame {
  if (fixed)
    return { top: 0, bottom: window.innerHeight }
  const parent = container.offsetParent
  if (parent instanceof HTMLElement && parent !== document.body) {
    const rect = parent.getBoundingClientRect()
    // Absolute positioning is relative to the padding box.
    const top = rect.top + parent.clientTop
    return { top, bottom: top + parent.clientHeight }
  }
  const root = document.documentElement
  const top = root.getBoundingClientRect().top
  return { top, bottom: top + root.scrollHeight }
}

function edge(target: Resolved, side: 'top' | 'bottom'): number | null {
  if (!target || target === 'parent')
    return null
  if (target === 'viewport')
    return side === 'top' ? 0 : window.innerHeight
  const rect = target.getBoundingClientRect()
  return side === 'top' ? rect.top : rect.bottom
}

/**
 * Makes the overlay's container take its top and bottom from other elements. The result is written to
 * the \`--slo-anchor-top\` / \`--slo-anchor-bottom\` custom properties of the container (not through reactive
 * state), so following a scrolling or resizing anchor never re-renders the panel's content.
 */
export function useSideLayoutOverlayAnchor(options: SideLayoutOverlayAnchorOptions) {
  let frameRequest = 0
  let retries = 0
  let lastTop: number | undefined
  let lastBottom: number | undefined
  let observer: ResizeObserver | undefined
  const observed = new Set<Element>()

  function write(container: HTMLElement, top: number | undefined, bottom: number | undefined) {
    if (top === lastTop && bottom === lastBottom)
      return
    lastTop = top
    lastBottom = bottom
    if (top === undefined)
      container.style.removeProperty('--slo-anchor-top')
    else
      container.style.setProperty('--slo-anchor-top', `${top}px`)
    if (bottom === undefined)
      container.style.removeProperty('--slo-anchor-bottom')
    else
      container.style.setProperty('--slo-anchor-bottom', `${bottom}px`)
  }

  function observe(elements: Array<Element | null | undefined>) {
    if (typeof ResizeObserver === 'undefined')
      return
    observer ??= new ResizeObserver(schedule)
    const wanted = new Set(elements.filter((element): element is Element => Boolean(element)))
    for (const element of observed) {
      if (!wanted.has(element)) {
        observer.unobserve(element)
        observed.delete(element)
      }
    }
    for (const element of wanted) {
      if (!observed.has(element)) {
        observer.observe(element)
        observed.add(element)
      }
    }
  }

  function measure() {
    frameRequest = 0
    const container = options.container.value
    if (!container)
      return
    const startTarget = options.start()
    const endTarget = options.end()
    if (startTarget === undefined && endTarget === undefined) {
      write(container, undefined, undefined)
      observe([])
      return
    }
    const startResolved = resolve(startTarget)
    const endResolved = resolve(endTarget)
    const unresolved = (startTarget !== undefined && startResolved === null) || (endTarget !== undefined && endResolved === null)
    if (unresolved && retries < MAX_RESOLVE_RETRIES) {
      retries++
      schedule()
    }
    else if (!unresolved) {
      retries = 0
    }
    const parent = container.offsetParent
    observe([
      startResolved instanceof HTMLElement ? startResolved : null,
      endResolved instanceof HTMLElement ? endResolved : null,
      options.fixed() ? null : parent,
    ])
    const frame = frameOf(container, options.fixed())
    const insets = resolveAnchorInsets(edge(startResolved, 'top'), edge(endResolved, 'bottom'), frame)
    write(container, insets.top, insets.bottom)
  }

  function schedule() {
    if (!frameRequest)
      frameRequest = requestAnimationFrame(measure)
  }

  // Anchors move with the window, with scrolling ancestors and when their size changes.
  window.addEventListener('resize', schedule)
  window.addEventListener('scroll', schedule, { capture: true, passive: true })

  watch(options.container, schedule, { flush: 'post' })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', schedule)
    window.removeEventListener('scroll', schedule, { capture: true })
    observer?.disconnect()
    observed.clear()
    if (frameRequest)
      cancelAnimationFrame(frameRequest)
  })

  return {
    /** Measures again (and retries anchors that did not exist yet). */
    refresh: () => {
      retries = 0
      schedule()
    },
  }
}
