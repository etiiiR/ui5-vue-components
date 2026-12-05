/**
 * Runtime theme switching. OpenUI5 Horizon is bundled with the control styles.
 * Additional theme variants are loaded on demand.
 */

export type Ui5ThemeName = 'sap_horizon' | 'sap_horizon_dark' | 'sap_horizon_hcb' | 'sap_horizon_hcw' | 'sap_modern_horizon' | 'sap_modern_horizon_light'

/** Themes selectable by the user. `auto` follows the operating system (see `resolveSystemUi5Theme`). */
export type Ui5ThemeChoice = Ui5ThemeName | 'auto'

export const UI5_THEMES: readonly Ui5ThemeName[] = ['sap_horizon', 'sap_horizon_dark', 'sap_horizon_hcb', 'sap_horizon_hcw', 'sap_modern_horizon', 'sap_modern_horizon_light']

export const UI5_THEME_STYLE_ID = 'ui5-vue-theme'

/** Loads the stylesheet text of a non-default theme. Replaceable for tests. */
export type Ui5ThemeLoader = (theme: Exclude<Ui5ThemeName, 'sap_horizon'>) => Promise<string>

const defaultLoaders: Record<Exclude<Ui5ThemeName, 'sap_horizon'>, () => Promise<{ default: string }>> = {
  sap_horizon_dark: () => import('../../../assets/openui5-horizon/sap_horizon_dark.css?inline'),
  sap_horizon_hcb: () => import('../../../assets/openui5-horizon/sap_horizon_hcb.css?inline'),
  sap_horizon_hcw: () => import('../../../assets/openui5-horizon/sap_horizon_hcw.css?inline'),
  sap_modern_horizon: () => import('../../../src/styles/themes/sap_modern_horizon.css?inline'),
  sap_modern_horizon_light: () => import('../../../src/styles/themes/sap_modern_horizon_light.css?inline'),
}

const defaultLoader: Ui5ThemeLoader = async theme => (await defaultLoaders[theme]()).default

/** The `color-scheme` the browser should use for native controls (scrollbars, form fields, …). */
export function ui5ThemeColorScheme(theme: Ui5ThemeName): 'light' | 'dark' {
  return theme === 'sap_horizon_dark' || theme === 'sap_horizon_hcb' || theme === 'sap_modern_horizon' ? 'dark' : 'light'
}

export function isUi5ThemeName(value: unknown): value is Ui5ThemeName {
  return typeof value === 'string' && (UI5_THEMES as readonly string[]).includes(value)
}

/** The theme matching the operating system: high contrast wins over dark, dark over light. */
export function resolveSystemUi5Theme(preferences: { dark: boolean, highContrast: boolean }): Ui5ThemeName {
  if (preferences.highContrast)
    return preferences.dark ? 'sap_horizon_hcb' : 'sap_horizon_hcw'
  return preferences.dark ? 'sap_horizon_dark' : 'sap_horizon'
}

function readSystemPreferences() {
  const match = (query: string) => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
  return { dark: match('(prefers-color-scheme: dark)'), highContrast: match('(forced-colors: active)') || match('(prefers-contrast: more)') }
}

let stopTrackingModernInput: (() => void) | undefined

function updateModernInputTracking(root: HTMLElement, enabled: boolean) {
  if (!enabled) {
    stopTrackingModernInput?.()
    stopTrackingModernInput = undefined
    root.removeAttribute('data-ui5-modern-input')
    return
  }
  if (stopTrackingModernInput)
    return

  const document = root.ownerDocument
  const onPointerDown = () => root.setAttribute('data-ui5-modern-input', 'pointer')
  const onKeyDown = (event: KeyboardEvent) => {
    // Modifiers and typing within a pointer-focused text field do not change its ring.
    if (event.key === 'Tab' || event.key === 'Escape' || event.key.startsWith('Arrow') || ['Enter', ' ', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      if (!event.altKey && !event.ctrlKey && !event.metaKey) {
        const editable = event.target instanceof Element && event.target.closest('input:not([readonly]):is(:not([type]), [type="text"], [type="search"], [type="email"], [type="password"], [type="url"], [type="tel"], [type="number"]), textarea:not([readonly]), [contenteditable="true"]')
        if (!editable || event.key === 'Tab' || event.key === 'Escape')
          root.setAttribute('data-ui5-modern-input', 'keyboard')
      }
    }
  }
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('keydown', onKeyDown, true)
  stopTrackingModernInput = () => {
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('keydown', onKeyDown, true)
  }
}

let currentTheme: Ui5ThemeName = 'sap_horizon'
let requestId = 0

/** The theme that was applied last (the light theme until `applyUi5Theme` runs). */
export function getUi5Theme(): Ui5ThemeName {
  if (typeof document !== 'undefined') {
    const fromDocument = document.documentElement.getAttribute('data-sap-ui-theme')
    if (isUi5ThemeName(fromDocument))
      return fromDocument
  }
  return currentTheme
}

/**
 * Switches the theme: loads the stylesheet, sets the `sapUiTheme-<theme>` class and `data-sap-ui-theme`
 * attribute on `<html>` (SAP selectors and parameters use them) and the matching `color-scheme`.
 * Resolves once the styles are in place. If called again before it finished, the older call is dropped.
 */
export async function applyUi5Theme(choice: Ui5ThemeChoice, options: { load?: Ui5ThemeLoader } = {}): Promise<Ui5ThemeName> {
  const theme = choice === 'auto' ? resolveSystemUi5Theme(readSystemPreferences()) : choice
  if (typeof document === 'undefined')
    return theme
  const request = ++requestId
  const css = theme === 'sap_horizon' ? undefined : await (options.load ?? defaultLoader)(theme)
  if (request !== requestId)
    return theme

  const root = document.documentElement
  let style = document.getElementById(UI5_THEME_STYLE_ID)
  if (css === undefined) {
    style?.remove()
  }
  else {
    if (!style) {
      style = document.createElement('style')
      style.id = UI5_THEME_STYLE_ID
    }
    style.textContent = css
    // Always the last child of <head>, so it wins over styles that were added after the first switch.
    document.head.append(style)
  }
  for (const name of UI5_THEMES)
    root.classList.toggle(`sapUiTheme-${name}`, name === theme)
  root.setAttribute('data-sap-ui-theme', theme)
  root.style.colorScheme = ui5ThemeColorScheme(theme)
  updateModernInputTracking(root, theme === 'sap_modern_horizon' || theme === 'sap_modern_horizon_light')
  currentTheme = theme
  return theme
}

/**
 * Keeps the theme in sync with the operating system (dark mode, high contrast) until the returned
 * function is called. Use together with `applyUi5Theme('auto')`.
 */
export function watchSystemUi5Theme(onChange: (theme: Ui5ThemeName) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function')
    return () => {}
  const lists = ['(prefers-color-scheme: dark)', '(forced-colors: active)', '(prefers-contrast: more)'].map(query => window.matchMedia(query))
  const listener = () => onChange(resolveSystemUi5Theme(readSystemPreferences()))
  for (const list of lists)
    list.addEventListener('change', listener)
  return () => {
    for (const list of lists)
      list.removeEventListener('change', listener)
  }
}
