/**
 * Mirrors the `<html>` attributes and device class the SAPUI5 core writes at
 * boot (`data-sap-ui-browser`, `data-sap-ui-os`, `sap-desktop`/`sap-tablet`/
 * `sap-phone`). SAP theme CSS uses them, e.g. `html[data-sap-ui-browser^='cr']`
 * or `html.sap-desktop .sapMIBar.sapMFooter-CTX`.
 */
export function getUi5BrowserToken(userAgent: string): string {
  const edge = /Edg(?:e|A|iOS)?\/(\d+)/.exec(userAgent)
  if (edge)
    return `ed${edge[1]}`
  const firefox = /(?:Firefox|FxiOS)\/(\d+)/.exec(userAgent)
  if (firefox)
    return `ff${firefox[1]}`
  const chrome = /(?:Chrome|CriOS)\/(\d+)/.exec(userAgent)
  if (chrome)
    return `cr${chrome[1]}`
  const safari = /Version\/(\d+)/.exec(userAgent)
  if (safari && userAgent.includes('Safari'))
    return `sf${safari[1]}`
  return ''
}

export function getUi5OsToken(userAgent: string): string {
  if (/Android/.test(userAgent))
    return 'Android'
  if (/iPhone|iPad|iPod/.test(userAgent))
    return 'iOS'
  if (/Windows/.test(userAgent))
    return 'win'
  if (/Mac OS X|Macintosh/.test(userAgent))
    return 'mac'
  if (/Linux|X11/.test(userAgent))
    return 'linux'
  return ''
}

export type Ui5DeviceSystem = 'desktop' | 'tablet' | 'phone'

export function getUi5DeviceSystem(userAgent: string): Ui5DeviceSystem {
  if (/iPhone|iPod/.test(userAgent) || (/Android/.test(userAgent) && /Mobile/.test(userAgent)))
    return 'phone'
  if (/iPad|Android/.test(userAgent))
    return 'tablet'
  return 'desktop'
}

const deviceClasses = ['sap-desktop', 'sap-tablet', 'sap-phone']

/** Device.media.RANGESETS.SAP_STANDARD: Phone < 600px, Tablet < 1024px, Desktop. */
export function getUi5StandardMediaRange(width: number): 'Phone' | 'Tablet' | 'Desktop' {
  return width < 600 ? 'Phone' : width < 1024 ? 'Tablet' : 'Desktop'
}

/** Device.media.RANGESETS.SAP_STANDARD_EXTENDED: Phone < 600px, Tablet < 1024px, Desktop < 1440px, LargeDesktop. */
export function getUi5StandardExtendedMediaRange(width: number): 'Phone' | 'Tablet' | 'Desktop' | 'LargeDesktop' {
  return width < 1440 ? getUi5StandardMediaRange(width) : 'LargeDesktop'
}

const mediaClassPattern = /^sapUiMedia-(?:Std|StdExt)-/
const mediaRoots = new WeakSet<HTMLElement>()

/**
 * The core initialises SAP_STANDARD and SAP_STANDARD_EXTENDED with CSS classes, so `<html>` carries
 * `sapUiMedia-Std-<range>` and `sapUiMedia-StdExt-<range>` (theme CSS such as `html.sap-desktop.sapUiMedia-Std-Tablet .sapMOHR`).
 */
export function applyUi5MediaRangeClasses(root: HTMLElement, width: number): void {
  const classes = [`sapUiMedia-Std-${getUi5StandardMediaRange(width)}`, `sapUiMedia-StdExt-${getUi5StandardExtendedMediaRange(width)}`]
  const stale = [...root.classList].filter(className => mediaClassPattern.test(className) && !classes.includes(className))
  root.classList.remove(...stale)
  root.classList.add(...classes)
}

export function applyUi5DocumentEnvironment(root: HTMLElement | undefined = typeof document === 'undefined' ? undefined : document.documentElement): void {
  if (!root || typeof navigator === 'undefined')
    return
  const browser = getUi5BrowserToken(navigator.userAgent)
  const os = getUi5OsToken(navigator.userAgent)
  if (browser && !root.hasAttribute('data-sap-ui-browser'))
    root.setAttribute('data-sap-ui-browser', browser)
  if (os && !root.hasAttribute('data-sap-ui-os'))
    root.setAttribute('data-sap-ui-os', os)
  if (!deviceClasses.some(className => root.classList.contains(className)))
    root.classList.add(`sap-${getUi5DeviceSystem(navigator.userAgent)}`)
  if (typeof window !== 'undefined' && !mediaRoots.has(root)) {
    mediaRoots.add(root)
    applyUi5MediaRangeClasses(root, window.innerWidth)
    window.addEventListener('resize', () => applyUi5MediaRangeClasses(root, window.innerWidth))
  }
}
