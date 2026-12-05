import { getUi5PopupNextZIndex } from '../ui5PopupZIndex'

/**
 * sap.ui.core.ShortcutHintsMixin: the shared shortcut hint popup (span.sapUiHintContainer > div.sapUiHintText). It
 * opens centered right below the element (flipped above when it does not fit), becomes visible after a second and
 * closes on focus out / mouse out. Phones and ?sap-ui-xx-noshortcuthints=true get no hints.
 */
let container: HTMLSpanElement | null = null
let visibilityTimer: ReturnType<typeof setTimeout> | undefined
let currentTarget: HTMLElement | null = null

function hintContainer() {
  if (!container) {
    container = document.createElement('span')
    container.className = 'sapUiHintContainer'
    const text = document.createElement('div')
    text.className = 'sapUiHintText'
    container.appendChild(text)
  }
  return container
}

/** ShortcutHintsMixin _isElementVisible / _isElementInViewport */
function isShown(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.right >= 0
    && rect.top <= window.innerHeight && rect.left <= window.innerWidth
}

/**
 * Popup.open(CenterTop of the hint at CenterBottom of the element, collision "flipfit"). The "0 8" offset of
 * ShortcutHintsMixin does not move the rendered SAPUI5 1.153 hint: it sits flush below the element (measured).
 */
function position(hint: HTMLElement, target: HTMLElement) {
  const rect = target.getBoundingClientRect()
  const width = hint.offsetWidth
  const height = hint.offsetHeight
  let top = rect.bottom
  if (top + height > window.innerHeight && rect.top - height >= 0)
    top = rect.top - height
  const left = Math.min(Math.max(rect.left + rect.width / 2 - width / 2, 0), Math.max(window.innerWidth - width, 0))
  hint.style.top = `${top + window.scrollY}px`
  hint.style.left = `${left + window.scrollX}px`
}

export function showUi5ShortcutHint(target: HTMLElement, text: string) {
  if (!isShown(target))
    return
  const hint = hintContainer()
  ;(hint.firstElementChild as HTMLElement).textContent = text
  if (!hint.isConnected) {
    Object.assign(hint.style, { position: 'absolute', display: 'block', visibility: 'hidden', zIndex: String(getUi5PopupNextZIndex()) })
    document.body.appendChild(hint)
  }
  currentTarget = target
  position(hint, target)
  clearTimeout(visibilityTimer)
  hint.style.visibility = 'hidden'
  visibilityTimer = setTimeout(() => {
    if (currentTarget === target && isShown(target))
      hint.style.visibility = 'visible'
  }, 1000)
}

export function hideUi5ShortcutHint() {
  clearTimeout(visibilityTimer)
  currentTarget = null
  container?.remove()
}

/** ShortcutHintsMixin.addConfig: no hints on phones or with sap-ui-xx-noshortcuthints=true. */
export function ui5ShortcutHintsEnabled(phone: boolean) {
  return !phone && !(typeof document !== 'undefined' && /sap-ui-xx-noshortcuthints=true/.test(document.location.search))
}

/**
 * The ShortcutHintsMixin event delegate on a container (for v-on): focusin / mouseover on an element matched by `selector`
 * opens the hint, focusout / mouseout closes it. A hovered element without a title gets an empty one while hovered
 * (no native tooltip next to the hint).
 */
export function ui5ShortcutHintHandlers(selector: () => string, text: () => string) {
  const match = (event: Event) => {
    const target = event.target
    return target instanceof Element ? target.closest<HTMLElement>(selector()) : null
  }
  const leaves = (event: MouseEvent, element: HTMLElement) => !(event.relatedTarget instanceof Node && element.contains(event.relatedTarget))
  return {
    focusin: (event: FocusEvent) => {
      const element = match(event)
      if (element)
        showUi5ShortcutHint(element, text())
    },
    focusout: (event: FocusEvent) => {
      if (match(event))
        hideUi5ShortcutHint()
    },
    mouseover: (event: MouseEvent) => {
      const element = match(event)
      if (!element || !leaves(event, element) || element.hasAttribute('disabled'))
        return
      if (!element.getAttribute('title'))
        element.setAttribute('title', '')
      showUi5ShortcutHint(element, text())
    },
    mouseout: (event: MouseEvent) => {
      const element = match(event)
      if (!element || !leaves(event, element))
        return
      if (element.getAttribute('title') === '')
        element.removeAttribute('title')
      hideUi5ShortcutHint()
    },
  }
}
