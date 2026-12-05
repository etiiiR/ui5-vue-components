/**
 * Mirrors the pinned OpenUI5 Device.system.tablet classification (Device isTablet), the counterpart of
 * isUi5PhoneDevice (a touch device that is not a tablet is a phone).
 */
export function isUi5TabletDevice(userAgent: string, platform: string, supportsTouch: boolean): boolean {
  const ios = /ipad|iphone|ipod/i.test(userAgent) || /^(?:ipad|iphone|ipod)$/i.test(platform)
  if (ios)
    return /ipad/i.test(userAgent) || /^ipad$/i.test(platform)
  if (/android/i.test(userAgent)) {
    if (supportsTouch)
      return /chrome/i.test(userAgent) && !/Mobile Safari\/[.0-9]+/.test(userAgent)
    // Desktop browser emulation: an Android user agent without "mobile" is a tablet.
    return !/mobile/i.test(userAgent)
  }
  // Windows, macOS (iPadOS desktop mode) and Linux (Android desktop mode): a touch device is a tablet.
  if (/^(?:win|mac|linux)/i.test(platform) || /windows nt|macintosh|linux/i.test(userAgent))
    return supportsTouch
  return false
}
