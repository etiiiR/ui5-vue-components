import type { Ui5FocusFailEvent } from './ui5InputBase'
import { nextTick } from 'vue'

function isElementVisible(element: HTMLElement, scope: HTMLElement) {
  let current: HTMLElement | null = element
  while (current) {
    if (current.hidden || current.inert || current.getAttribute('aria-hidden') === 'true')
      return false
    const style = getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse')
      return false
    if (current === scope)
      return true
    current = current.parentElement
  }
  return false
}

function hasTabIndex(element: HTMLElement) {
  const value = element.getAttribute('tabindex')
  return value !== null && Number.isFinite(Number(value))
}

function isFocusable(element: HTMLElement, scope: HTMLElement) {
  if (!isElementVisible(element, scope))
    return false
  const tagName = element.tagName.toLowerCase()
  if (/^(?:input|select|textarea|button|object)$/.test(tagName))
    return !element.matches(':disabled')
  if (tagName === 'a')
    return element.hasAttribute('href') || hasTabIndex(element)
  return hasTabIndex(element)
}

function isTabbable(element: HTMLElement, scope: HTMLElement) {
  if (!isFocusable(element, scope))
    return false
  const tabindex = element.getAttribute('tabindex')
  if (tabindex !== null && Number(tabindex) < 0)
    return false
  return !element.closest('.sapUiSkipFocusFail, .sapUiTableOuterBefore, .sapUiTableOuterAfter')
}

function getTabbableElements(scope: HTMLElement) {
  return Array.from(scope.querySelectorAll<HTMLElement>('*')).filter(element => isTabbable(element, scope))
}

function findFocusTarget(source: HTMLElement, scope: HTMLElement) {
  if (!scope.contains(source)) {
    return getTabbableElements(scope)[0] ?? (isFocusable(scope, scope) ? scope : null)
  }

  const tabbableElements = getTabbableElements(scope)
  const isAfterSource = (element: HTMLElement) =>
    !source.contains(element)
    && Boolean(source.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
  const next = tabbableElements.find(isAfterSource)
  if (next)
    return next

  const previous = tabbableElements.filter(element =>
    !source.contains(element)
    && Boolean(source.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING),
  )
  if (previous.length)
    return previous.at(-1)!

  return isTabbable(scope, scope) ? scope : null
}

function hasFocusMovedToAnotherFocusableElement(original: HTMLElement) {
  const activeElement = document.activeElement
  return activeElement instanceof HTMLElement
    && !original.contains(activeElement)
    && isFocusable(activeElement, document.documentElement)
}

/**
 * Implements the DOM portion of OpenUI5 Element.onfocusfail for Vue control
 * containers. The source control has already captured focusfail before Vue
 * replaces or disables its focused DOM node.
 */
export function handleUi5FocusFail(event: Event, scope: HTMLElement | null) {
  if (!scope || !(event instanceof CustomEvent))
    return

  const focusFail = event.detail as Ui5FocusFailEvent | undefined
  const source = focusFail?.srcControl
  const original = source?.getDomRef()
  if (!source || !original)
    return

  const target = findFocusTarget(original, scope)
  if (!target)
    return

  event.stopPropagation()
  const focusTarget = () => {
    if (focusFail.mode === 'rendering_pending'
      && scope.contains(source.getDomRef() ?? original)
      && source.getVisible?.() !== false
      && source.getEnabled?.() !== false) {
      return
    }
    if (hasFocusMovedToAnotherFocusableElement(original))
      return

    const currentTarget = target.isConnected && isTabbable(target, scope)
      ? target
      : findFocusTarget(original, scope)
    currentTarget?.focus({ preventScroll: true })
  }

  if (focusFail.mode === 'sync')
    focusTarget()
  else if (focusFail.mode === 'rendering_pending')
    void nextTick(focusTarget)
  else
    void Promise.resolve().then(focusTarget)
}
