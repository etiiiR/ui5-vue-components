import { describe, expect, it } from 'vitest'
import { applyUi5DocumentEnvironment, applyUi5MediaRangeClasses, getUi5BrowserToken, getUi5DeviceSystem, getUi5OsToken, getUi5StandardExtendedMediaRange, getUi5StandardMediaRange } from '../../packages/ui5-vue/src/ui5DocumentEnvironment'

const chromeMac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36'

describe('sAPUI5 document environment', () => {
  it('derives the SAP browser, OS and device tokens', () => {
    expect(getUi5BrowserToken(chromeMac)).toBe('cr157')
    expect(getUi5BrowserToken(`${chromeMac} Edg/157.0.0.0`)).toBe('ed157')
    expect(getUi5BrowserToken('Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0')).toBe('ff140')
    expect(getUi5BrowserToken('Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15')).toBe('sf18')
    expect(getUi5OsToken(chromeMac)).toBe('mac')
    expect(getUi5DeviceSystem(chromeMac)).toBe('desktop')
    expect(getUi5DeviceSystem('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('phone')
    expect(getUi5DeviceSystem('Mozilla/5.0 (Linux; Android 14; Tab)')).toBe('tablet')
  })

  it('writes the attributes and device class once without overriding existing values', () => {
    const root = document.createElement('html')
    root.setAttribute('data-sap-ui-browser', 'ff1')
    applyUi5DocumentEnvironment(root)
    expect(root.getAttribute('data-sap-ui-browser')).toBe('ff1')
    expect(root.classList.contains('sap-desktop')).toBe(true)
    root.classList.replace('sap-desktop', 'sap-phone')
    applyUi5DocumentEnvironment(root)
    expect(root.classList.contains('sap-desktop')).toBe(false)
  })

  it('writes the SAP_STANDARD / SAP_STANDARD_EXTENDED media range classes like Device.media with CSS classes', () => {
    expect([599, 600, 1023, 1024, 1439, 1440].map(getUi5StandardMediaRange)).toEqual(['Phone', 'Tablet', 'Tablet', 'Desktop', 'Desktop', 'Desktop'])
    expect([599, 1023, 1439, 1440].map(getUi5StandardExtendedMediaRange)).toEqual(['Phone', 'Tablet', 'Desktop', 'LargeDesktop'])
    const root = document.createElement('html')
    applyUi5MediaRangeClasses(root, 722)
    expect([...root.classList]).toEqual(['sapUiMedia-Std-Tablet', 'sapUiMedia-StdExt-Tablet'])
    applyUi5MediaRangeClasses(root, 1500)
    expect([...root.classList]).toEqual(['sapUiMedia-Std-Desktop', 'sapUiMedia-StdExt-LargeDesktop'])
  })
})
