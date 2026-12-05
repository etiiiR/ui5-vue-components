/** Mirrors the pinned OpenUI5 Device.system.phone classification for control hooks. */
export function isUi5PhoneDevice(userAgent: string, platform: string, supportsTouch: boolean): boolean {
  const isIOS = /ipad|iphone|ipod/i.test(userAgent) || /^(?:ipad|iphone|ipod)$/i.test(platform)
  const isAndroid = /android/i.test(userAgent)
  let isTablet: boolean

  if (isIOS) {
    isTablet = /ipad/i.test(userAgent) || /^ipad$/i.test(platform)
  }
  else if (isAndroid) {
    isTablet = supportsTouch
      ? /chrome/i.test(userAgent) && !/Mobile Safari\/[.0-9]+/.test(userAgent)
      : !/android.*mobile/i.test(userAgent)
  }
  else if (/^(?:win|mac|linux)/i.test(platform) || /windows nt|macintosh|linux/i.test(userAgent)) {
    isTablet = supportsTouch
  }
  else {
    isTablet = false
  }

  return supportsTouch && !isTablet
}

/** Mirrors the mobile-device gate used by OpenUI5 TimePicker mask handling. */
export function isUi5MobileDevice(userAgent: string, platform: string, supportsTouch: boolean): boolean {
  if (!supportsTouch)
    return false

  const normalizedPlatform = platform.toLowerCase()
  return /android|iphone|ipad|ipod|windows phone/i.test(userAgent)
    || normalizedPlatform === 'ipad'
    || normalizedPlatform === 'iphone'
    || normalizedPlatform === 'ipod'
    || normalizedPlatform === 'macintel'
}

/** Mirrors the pinned OpenUI5 Device.os.macintosh classification used for shortcut labels. */
export function isUi5Macintosh(userAgent: string, platform: string): boolean {
  // Device.js OS detection, kept verbatim so the classification matches SAPUI5; it only reads the browser's own UA.
  // eslint-disable-next-line regexp/no-super-linear-backtracking, regexp/optimal-quantifier-concatenation
  const platformMatch = userAgent.match(/\(([a-zA-Z ]+);\sU?;?(\D+)([\d._]*)[^\n\r)\u2028\u2029]*\)[^\d\n\r\u2028\u2029]*(?:\d[^\n\r)\u2028\u2029]*\)[^\d\n\r\u2028\u2029]*)*(?:[\n\r\u2028\u2029]\D*)?([\d.]*)\s/)
  if (platformMatch && (/iPhone|iPad|iPod/.test(platformMatch[0]) || /Android/.test(platformMatch[2])))
    return false

  // OpenUI5 falls back to the navigator platform for desktop operating systems.
  // This intentionally classifies iPad Safari in desktop mode as Macintosh.
  return platform.includes('Mac')
}

/** Mirrors the pinned OpenUI5 `Device.browser.safari` classification used by InputBase. */
export function isUi5SafariBrowser(userAgent: string): boolean {
  if (!/AppleWebKit/i.test(userAgent))
    return false

  const isChromium = /(?:Chrome|CriOS)\/\d+\.\d+.\d/.test(userAgent)
  const isFirefoxOnIOS = /FxiOS\/\d+\.\d/.test(userAgent)
  const isAndroidBrowser = /Android .+ Version\/\d+\.\d/.test(userAgent)

  if (isChromium || isFirefoxOnIOS || isAndroidBrowser)
    return false

  return /Version\/\d+\.\d.*Safari/.test(userAgent) || /iPhone|iPad|iPod/.test(userAgent)
}
