import { afterEach, describe, expect, it, vi } from 'vitest'
import { hideUi5ShortcutHint, showUi5ShortcutHint, ui5ShortcutHintHandlers, ui5ShortcutHintsEnabled } from '../../packages/ui5-vue/src/internal/ui5ShortcutHint'
import { isUi5TabletDevice } from '../../packages/ui5-vue/src/ui5DeviceTablet'

function button() {
  const element = document.createElement('button')
  element.id = 'go'
  document.body.appendChild(element)
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ x: 100, y: 20, left: 100, top: 20, width: 40, height: 36, right: 140, bottom: 56, toJSON: () => ({}) } as DOMRect)
  return element
}

afterEach(() => {
  hideUi5ShortcutHint()
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('sap.ui.core.ShortcutHintsMixin hint', () => {
  it('opens the shared hint below the element and shows it after a second', () => {
    vi.useFakeTimers()
    const target = button()
    showUi5ShortcutHint(target, 'Enter')
    const hint = document.querySelector<HTMLElement>('.sapUiHintContainer')!
    expect(hint.querySelector('.sapUiHintText')?.textContent).toBe('Enter')
    expect([hint.style.position, hint.style.display, hint.style.visibility, hint.style.top]).toEqual(['absolute', 'block', 'hidden', '56px'])
    vi.advanceTimersByTime(1000)
    expect(hint.style.visibility).toBe('visible')
    hideUi5ShortcutHint()
    expect(document.querySelector('.sapUiHintContainer')).toBeNull()
  })

  it('handles focus and hover like the mixin delegate, with an empty title while hovered', () => {
    const target = button()
    const handlers = ui5ShortcutHintHandlers(() => '#go', () => 'Enter')
    handlers.focusin(new FocusEvent('focusin', { relatedTarget: null }) as FocusEvent & { target: EventTarget })
    expect(document.querySelector('.sapUiHintContainer')).toBeNull()
    const focus = new FocusEvent('focusin')
    Object.defineProperty(focus, 'target', { value: target })
    handlers.focusin(focus)
    expect(document.querySelector('.sapUiHintContainer')).not.toBeNull()
    const blur = new FocusEvent('focusout')
    Object.defineProperty(blur, 'target', { value: target })
    handlers.focusout(blur)
    expect(document.querySelector('.sapUiHintContainer')).toBeNull()
    const over = new MouseEvent('mouseover', { relatedTarget: document.body })
    Object.defineProperty(over, 'target', { value: target })
    handlers.mouseover(over)
    expect(target.getAttribute('title')).toBe('')
    expect(document.querySelector('.sapUiHintContainer')).not.toBeNull()
    const out = new MouseEvent('mouseout', { relatedTarget: document.body })
    Object.defineProperty(out, 'target', { value: target })
    handlers.mouseout(out)
    expect(target.hasAttribute('title')).toBe(false)
    expect(document.querySelector('.sapUiHintContainer')).toBeNull()
    expect(ui5ShortcutHintsEnabled(true)).toBe(false)
    expect(ui5ShortcutHintsEnabled(false)).toBe(true)
  })
})

describe('device.system.tablet', () => {
  it('classifies iPad, Android tablets and touch desktops as tablets', () => {
    expect(isUi5TabletDevice('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 'iPad', true)).toBe(true)
    expect(isUi5TabletDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 'iPhone', true)).toBe(false)
    expect(isUi5TabletDevice('Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/120 Safari/537.36', 'Linux armv8l', true)).toBe(true)
    expect(isUi5TabletDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', 'Linux armv8l', true)).toBe(false)
    expect(isUi5TabletDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', true)).toBe(true)
    expect(isUi5TabletDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32', false)).toBe(false)
  })
})
