import { describe, expect, it } from 'vitest'
import { isUi5Macintosh, isUi5MobileDevice, isUi5PhoneDevice, isUi5SafariBrowser } from '../../packages/ui5-vue/src/ui5Device'

const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const iPad = 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const androidPhone = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'
const androidTablet = 'Mozilla/5.0 (Linux; Android 15; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
const androidStock = 'Mozilla/5.0 (Linux; U; Android 4.4; en-us; Nexus 7) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30'
const macSafari = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const macChrome = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const iOSFirefox = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/132.0 Mobile/15E148 Safari/605.1.15'
const windowsEdge = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'

describe('ui5Device (sap.ui.Device classifications)', () => {
  it('classifies phones and tablets like Device.system', () => {
    expect(isUi5PhoneDevice(iPhone, 'iPhone', true)).toBe(true)
    expect(isUi5PhoneDevice(iPad, 'iPad', true)).toBe(false)
    expect(isUi5PhoneDevice(androidPhone, 'Linux armv8l', true)).toBe(true)
    expect(isUi5PhoneDevice(androidTablet, 'Linux armv8l', true)).toBe(false)
    // Without touch the Android tablet test falls back to "android ... mobile" in the user agent.
    expect(isUi5PhoneDevice(androidPhone, 'Linux armv8l', false)).toBe(false)
    expect(isUi5PhoneDevice(windowsEdge, 'Win32', false)).toBe(false)
    expect(isUi5PhoneDevice(windowsEdge, 'Win32', true)).toBe(false)
    // Touch on an unrecognised system counts as a phone, as in Device.system.phone.
    expect(isUi5PhoneDevice('Mozilla/5.0 (X11) jsdom/30', '', true)).toBe(true)
  })

  it('detects mobile devices for the TimePicker mask gate', () => {
    expect(isUi5MobileDevice(androidPhone, 'Linux armv8l', true)).toBe(true)
    expect(isUi5MobileDevice(macChrome, 'MacIntel', true)).toBe(true)
    expect(isUi5MobileDevice(macChrome, 'MacIntel', false)).toBe(false)
  })

  it('detects Safari like Device.browser.safari', () => {
    expect(isUi5SafariBrowser(macSafari)).toBe(true)
    expect(isUi5SafariBrowser(iPhone)).toBe(true)
    expect(isUi5SafariBrowser(macChrome)).toBe(false)
    expect(isUi5SafariBrowser(iOSFirefox)).toBe(false)
    expect(isUi5SafariBrowser(androidStock)).toBe(false)
    expect(isUi5SafariBrowser(windowsEdge)).toBe(false)
  })

  it('detects Macintosh like Device.os.macintosh', () => {
    expect(isUi5Macintosh(macSafari, 'MacIntel')).toBe(true)
    expect(isUi5Macintosh(iPhone, 'iPhone')).toBe(false)
    expect(isUi5Macintosh(windowsEdge, 'Win32')).toBe(false)
  })
})
