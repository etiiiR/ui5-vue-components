import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyUi5Theme, getUi5Theme, isUi5ThemeName, resolveSystemUi5Theme, UI5_THEME_STYLE_ID, ui5ThemeColorScheme, watchSystemUi5Theme } from '../../packages/ui5-vue/src/ui5Theme'

const load = vi.fn(async (theme: string) => `.theme-${theme} { color: red }`)
const styleElement = () => document.getElementById(UI5_THEME_STYLE_ID)

afterEach(async () => {
  load.mockClear()
  await applyUi5Theme('sap_horizon', { load })
})

describe('ui5 theme helpers', () => {
  it('validates theme names', () => {
    expect(isUi5ThemeName('sap_horizon_dark')).toBe(true)
    expect(isUi5ThemeName('sap_modern_horizon')).toBe(true)
    expect(isUi5ThemeName('sap_modern_horizon_light')).toBe(true)
    expect(isUi5ThemeName('sap_fiori_3')).toBe(false)
    expect(isUi5ThemeName(undefined)).toBe(false)
  })

  it('maps themes to the native color scheme', () => {
    expect(ui5ThemeColorScheme('sap_horizon')).toBe('light')
    expect(ui5ThemeColorScheme('sap_horizon_dark')).toBe('dark')
    expect(ui5ThemeColorScheme('sap_horizon_hcb')).toBe('dark')
    expect(ui5ThemeColorScheme('sap_horizon_hcw')).toBe('light')
    expect(ui5ThemeColorScheme('sap_modern_horizon')).toBe('dark')
    expect(ui5ThemeColorScheme('sap_modern_horizon_light')).toBe('light')
  })

  it('resolves the system theme with high contrast before dark', () => {
    expect(resolveSystemUi5Theme({ dark: false, highContrast: false })).toBe('sap_horizon')
    expect(resolveSystemUi5Theme({ dark: true, highContrast: false })).toBe('sap_horizon_dark')
    expect(resolveSystemUi5Theme({ dark: true, highContrast: true })).toBe('sap_horizon_hcb')
    expect(resolveSystemUi5Theme({ dark: false, highContrast: true })).toBe('sap_horizon_hcw')
  })
})

describe('applyUi5Theme', () => {
  it('loads the dark stylesheet into one style element and marks the document', async () => {
    await applyUi5Theme('sap_horizon_dark', { load })

    expect(load).toHaveBeenCalledWith('sap_horizon_dark')
    expect(styleElement()?.textContent).toBe('.theme-sap_horizon_dark { color: red }')
    expect(document.documentElement.classList.contains('sapUiTheme-sap_horizon_dark')).toBe(true)
    expect(document.documentElement.classList.contains('sapUiTheme-sap_horizon')).toBe(false)
    expect(document.documentElement.getAttribute('data-sap-ui-theme')).toBe('sap_horizon_dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(getUi5Theme()).toBe('sap_horizon_dark')
  })

  it('loads Modern Horizon on top of the light theme and marks the document as dark', async () => {
    await applyUi5Theme('sap_modern_horizon', { load })

    expect(load).toHaveBeenCalledWith('sap_modern_horizon')
    expect(styleElement()?.textContent).toBe('.theme-sap_modern_horizon { color: red }')
    expect(document.documentElement.classList.contains('sapUiTheme-sap_modern_horizon')).toBe(true)
    expect(document.documentElement.classList.contains('sapUiTheme-sap_horizon')).toBe(false)
    expect(document.documentElement.getAttribute('data-sap-ui-theme')).toBe('sap_modern_horizon')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(getUi5Theme()).toBe('sap_modern_horizon')
  })

  it('loads Modern Horizon Light with its own class and a light colour scheme', async () => {
    await applyUi5Theme('sap_modern_horizon_light', { load })

    expect(load).toHaveBeenCalledWith('sap_modern_horizon_light')
    expect(document.documentElement.classList.contains('sapUiTheme-sap_modern_horizon_light')).toBe(true)
    expect(document.documentElement.classList.contains('sapUiTheme-sap_modern_horizon')).toBe(false)
    expect(document.documentElement.getAttribute('data-sap-ui-theme')).toBe('sap_modern_horizon_light')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('reuses the style element when switching between non-default themes', async () => {
    await applyUi5Theme('sap_horizon_dark', { load })
    const first = styleElement()
    await applyUi5Theme('sap_horizon_hcb', { load })

    expect(styleElement()).toBe(first)
    expect(document.querySelectorAll(`#${UI5_THEME_STYLE_ID}`)).toHaveLength(1)
    expect(styleElement()?.textContent).toContain('sap_horizon_hcb')
    expect(document.documentElement.classList.contains('sapUiTheme-sap_horizon_dark')).toBe(false)
    expect(document.documentElement.classList.contains('sapUiTheme-sap_horizon_hcb')).toBe(true)
  })

  it('removes the stylesheet again for the light theme without loading anything', async () => {
    await applyUi5Theme('sap_horizon_dark', { load })
    load.mockClear()
    await applyUi5Theme('sap_horizon', { load })

    expect(load).not.toHaveBeenCalled()
    expect(styleElement()).toBeNull()
    expect(document.documentElement.classList.contains('sapUiTheme-sap_horizon')).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('keeps the theme stylesheet as the last element of the head', async () => {
    await applyUi5Theme('sap_horizon_dark', { load })
    const later = document.createElement('style')
    document.head.append(later)
    await applyUi5Theme('sap_horizon_hcw', { load })

    expect(document.head.lastElementChild).toBe(styleElement())
    later.remove()
  })

  it('drops an older call that finishes after a newer one', async () => {
    let releaseDark: (css: string) => void = () => {}
    const slowLoad = vi.fn((theme: string) => theme === 'sap_horizon_dark'
      ? new Promise<string>((resolve) => { releaseDark = resolve })
      : Promise.resolve('.fast { color: blue }'))

    const dark = applyUi5Theme('sap_horizon_dark', { load: slowLoad })
    await applyUi5Theme('sap_horizon_hcw', { load: slowLoad })
    releaseDark('.slow { color: red }')
    await dark

    expect(styleElement()?.textContent).toBe('.fast { color: blue }')
    expect(getUi5Theme()).toBe('sap_horizon_hcw')
  })

  it('follows the system preference for auto', async () => {
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({ matches: query === '(prefers-color-scheme: dark)', addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
    try {
      expect(await applyUi5Theme('auto', { load })).toBe('sap_horizon_dark')
      expect(getUi5Theme()).toBe('sap_horizon_dark')
    }
    finally {
      window.matchMedia = original
    }
  })
})

describe('watchSystemUi5Theme', () => {
  it('reports the resolved theme when a preference changes and stops after cleanup', () => {
    const listeners = new Set<() => void>()
    const original = window.matchMedia
    let dark = false
    window.matchMedia = ((query: string) => ({
      get matches() { return query === '(prefers-color-scheme: dark)' && dark },
      addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener),
    })) as unknown as typeof window.matchMedia
    try {
      const seen: string[] = []
      const stop = watchSystemUi5Theme(theme => seen.push(theme))
      dark = true
      for (const listener of listeners)
        listener()
      expect(seen).toEqual(['sap_horizon_dark'])

      stop()
      expect(listeners.size).toBe(0)
    }
    finally {
      window.matchMedia = original
    }
  })
})

it('tracks mouse and keyboard input across both Modern Horizon themes and cleans up on exit', async () => {
  const root = document.documentElement
  await applyUi5Theme('sap_modern_horizon', { load })
  document.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  expect(root.dataset.ui5ModernInput).toBe('pointer')
  await applyUi5Theme('sap_modern_horizon_light', { load })
  expect(root.dataset.ui5ModernInput).toBe('pointer')

  const field = document.createElement('input')
  document.body.append(field)
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  expect(root.dataset.ui5ModernInput).toBe('pointer')
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
  expect(root.dataset.ui5ModernInput).toBe('keyboard')
  field.remove()

  await applyUi5Theme('sap_horizon_dark', { load })
  document.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  expect(root.dataset.ui5ModernInput).toBeUndefined()
})
