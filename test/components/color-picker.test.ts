import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { invisibleMessageTexts } from '../../packages/ui5-vue/src/internal/invisibleMessage'
import Ui5ColorPicker from '../../packages/ui5-vue/src/Ui5ColorPicker.vue'

const mountPicker = (props: Record<string, unknown> = {}) => mount(Ui5ColorPicker, { attachTo: document.body, props: { colorString: '#ff8800', ...props } })
async function typeInto(wrapper: ReturnType<typeof mountPicker>, selector: string, value: string) {
  const input = wrapper.get(`${selector} input`)
  ;(input.element as HTMLInputElement).value = value
  await input.trigger('input')
  await input.trigger('change')
  await nextTick()
}

describe('sap.ui.unified.ColorPicker', () => {
  it('renders the SAPUI5 default markup and the parsed color', () => {
    const w = mountPicker()
    expect(w.attributes('role')).toBe('group')
    expect(w.classes()).toEqual(expect.arrayContaining(['sapUiColorPicker-ColorPickerMatrix', 'sapUiColorPicker-Default', 'sapUnifiedColorPicker', 'sapUiCPDisplayRGB']))
    expect(w.find('.sapUiColorPicker-ColorPickerBox').attributes('role')).toBe('presentation')
    expect(w.find('.sapUiColorPicker-ColorPickerCircle').exists()).toBe(true)
    expect(w.findAll('.sapMSlider')).toHaveLength(2)
    expect((w.get('.sapUiColorPicker-ColorPickerHexField input').element as HTMLInputElement).value).toBe('ff8800')
    expect((w.get(`#${CSS_ID(w, 'rF')} input`).element as HTMLInputElement).value).toBe('255')
    expect(w.findAll('.sapUiCPRGBText .sapUiCPText').map(e => e.text())).toEqual(['R', 'G', 'B', 'A'])
    expect(w.findAll('.sapUiCPHSLVText .sapUiCPText').map(e => e.text())).toEqual(['H', 'S', 'V', 'A'])
    w.unmount()
  })
  it('fires change and liveChange with the SAPUI5 parameters when a field changes', async () => {
    const w = mountPicker()
    await typeInto(w, `#${CSS_ID(w, 'rF')}`, '0')
    const change = w.emitted('change')?.[0]?.[0] as Record<string, unknown>
    expect(change).toMatchObject({ r: 0, g: 136, b: 0, hex: '#008800', alpha: 1, colorString: 'rgb(0,136,0)' })
    expect(w.emitted('liveChange')).toHaveLength(1)
    expect(w.emitted('update:colorString')?.[0]).toEqual(['rgb(0,136,0)'])
    w.unmount()
  })
  it('accepts a hex value with alpha and rejects invalid hex', async () => {
    const w = mountPicker()
    await typeInto(w, '.sapUiColorPicker-ColorPickerHexField', '00ff0080')
    expect(w.emitted('change')?.[0]?.[0]).toMatchObject({ hex: '#00ff00', alpha: 0.5 })
    await typeInto(w, '.sapUiColorPicker-ColorPickerHexField', 'zzz')
    expect(w.emitted('change')).toHaveLength(1)
    expect(w.find('.sapUiColorPicker-ColorPickerHexField .sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
    w.unmount()
  })
  it('edits the HSV fields and the alpha', async () => {
    const w = mountPicker({ colorString: '#ff0000' })
    await typeInto(w, `#${CSS_ID(w, 'hF')}`, '120')
    expect(w.emitted('change')?.[0]?.[0]).toMatchObject({ h: 120, hex: '#00ff00' })
    await typeInto(w, `#${CSS_ID(w, 'aF')}`, '0.25')
    expect(w.emitted('change')?.[1]?.[0]).toMatchObject({ alpha: 0.25, colorString: 'rgba(0,255,0, 0.25)' })
    w.unmount()
  })
  it('uses lightness and HSL parsing in HSL mode', () => {
    const w = mountPicker({ mode: 'HSL', colorString: 'hsl(120,100%,50%)' })
    expect(w.classes()).toContain('sapUiColorPickerHSL')
    expect(w.find(`#${CSS_ID(w, 'lF')}`).exists()).toBe(true)
    expect(w.findAll('.sapUiCPHSLVText .sapUiCPText')[2]!.text()).toBe('L')
    w.unmount()
  })
  it('toggles the RGB and HSV rows with the toggle button', async () => {
    const w = mountPicker()
    await w.get(`#${CSS_ID(w, 'toggleMode')}`).trigger('click')
    expect(w.classes()).not.toContain('sapUiCPDisplayRGB')
    w.unmount()
  })
  it('hides the input rows in the simplified display mode', () => {
    const w = mountPicker({ displayMode: 'Simplified' })
    expect(w.find('.sapUiCPDefaultWrapper').exists()).toBe(false)
    expect(w.classes()).toContain('sapUiColorPicker-Simplified')
    w.unmount()
  })
  it('exposes getRGB and isColor', () => {
    const w = mountPicker()
    const api = w.vm as unknown as { getRGB: () => unknown, isColor: (value: string) => boolean }
    expect(api.getRGB()).toEqual({ r: 255, g: 136, b: 0 })
    expect(api.isColor('red')).toBe(true)
    expect(api.isColor('nope')).toBe(false)
    w.unmount()
  })
})

function CSS_ID(w: ReturnType<typeof mountPicker>, suffix: string) {
  return `${w.attributes('id')}-${suffix}`
}

describe('sap.ui.unified.ColorPicker color mode announcement', () => {
  it('announces the newly visible mode with its field values on toggle (_getColorFieldsAnnouncementText)', async () => {
    const wrapper = mount(Ui5ColorPicker, { props: { id: 'cpa', colorString: 'rgb(255, 0, 0)' } })
    await wrapper.get('#cpa-toggleMode').trigger('click')
    expect(invisibleMessageTexts.Polite.value).toBe('Color mode changed to HSV. Current values: Hue 0, Saturation 100 %, Value 100, Alpha 1.')
    await wrapper.get('#cpa-toggleMode').trigger('click')
    expect(invisibleMessageTexts.Polite.value).toBe('Color mode changed to RGB. Current values: Red 255, Green 0, Blue 0, Alpha 1.')
  })
})

describe('colorPicker 1.153 layouts', () => {
  it('renders the Large layout with the RGB / HSL output radio buttons enabling one field set', async () => {
    const w = mountPicker({ id: 'lcp', displayMode: 'Large' })
    const order = ['sapUiColorPicker-ColorPickerBox', 'sapUiCPSlidersWrapper', 'sapUiCPComparisonWrapper', 'sapUiCPHexWrapper', 'sapUiColorPicker-ColorPickerHexField', 'sapMRbG', 'sapUiCPRGBA', 'sapUiCPRGBText', 'sapUiCPHSLV', 'sapUiCPHSLVText']
    expect([...w.element.children].map((child, index) => child.classList.contains(order[index]!))).toEqual(order.map(() => true))
    expect(w.find('#lcp-toggleMode').exists()).toBe(false)
    expect(w.findAll('.sapUiCPRB').map(rb => rb.attributes('title'))).toEqual(['RGB Mode', 'HSL Mode'])
    expect(w.get('#lcp-hF input').attributes('disabled')).toBeDefined()
    expect(w.get('#lcp-rF input').attributes('disabled')).toBeUndefined()
    expect(w.find('#lcp-aF2').exists()).toBe(true)
    await w.findAll('.sapUiCPRB')[1]!.trigger('click')
    expect(w.get('#lcp-rF input').attributes('disabled')).toBeDefined()
    expect(w.get('#lcp-hF input').attributes('disabled')).toBeUndefined()
    expect(w.emitted('change')?.at(-1)?.[0]).toMatchObject({ formatHSL: true, colorString: expect.stringMatching(/^hsl/) })
    w.unmount()
  })

  it('renders only the hue slider, swatches and hex field in Simplified', () => {
    const w = mountPicker({ id: 'scp', displayMode: 'Simplified' })
    expect(w.find('#scp-hSLD').exists()).toBe(true)
    expect(w.find('#scp-aSLD').exists()).toBe(false)
    expect(w.find('.sapUiCPDefaultWrapper').exists()).toBe(false)
    expect(w.find('#scp-hxF').exists()).toBe(true)
    w.unmount()
  })

  it('renders the Simplified layout with the hex row at high zoom', () => {
    const width = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 300 })
    try {
      const w = mountPicker({ id: 'zcp' })
      expect(w.classes()).toEqual(expect.arrayContaining(['sapUiColorPicker-Simplified', 'sapUiCPHighZoom']))
      expect(w.find('.sapUiCPHexRow .sapUiCPHexWrapper #zcp-hxF').exists()).toBe(true)
      expect(w.find('#zcp-aSLD').exists()).toBe(false)
      w.unmount()
    }
    finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
    }
  })

  it('uses the phone layout and cycles Hex, HSL and RGB fields with the toggle button', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l', maxTouchPoints: 5, language: 'en-US' })
    try {
      const w = mountPicker({ id: 'pcp' })
      expect(w.classes()).toEqual(expect.arrayContaining(['sapUiCPPhone', 'sapUiCPDisplayRGB', 'sapUiCPHexVisible']))
      expect(w.find('.sapUiCPPhoneContent .sapUiCPSlidersPhone .sapUiCPSlidersWrapper').exists()).toBe(true)
      expect(w.find('.sapUiCPComparisonWrapperPhone').exists()).toBe(true)
      expect(w.find('.sapUiCPDefaultWrapper > #pcp-hxF').exists()).toBe(true)
      await w.get('#pcp-toggleMode').trigger('click')
      expect(w.classes()).toEqual(expect.arrayContaining(['sapUiCPHideHex']))
      expect(w.classes()).not.toContain('sapUiCPDisplayRGB')
      await w.get('#pcp-toggleMode').trigger('click')
      expect(w.classes()).toContain('sapUiCPDisplayRGB')
      await w.get('#pcp-toggleMode').trigger('click')
      expect(w.classes()).toContain('sapUiCPHexVisible')
      expect(w.classes()).not.toContain('sapUiCPHideHex')
      w.unmount()
    }
    finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('colorPicker 1.153 color box and alpha slider', () => {
  it('maps the box x to the value and y to the inverse saturation like _ColorPickerBox', async () => {
    const w = mountPicker({ id: 'bcp', colorString: 'hsv(200,50,50)' })
    const box = w.get('#bcp-cpBox').element as HTMLElement
    vi.spyOn(box, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}) })
    box.dispatchEvent(new MouseEvent('pointerdown', { clientX: 150, clientY: 50, bubbles: true }))
    await nextTick()
    expect(w.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ h: 200, s: 75, v: 75 })
    expect((w.get('#bcp-cpBox-cpCur').element as HTMLElement).style.left).toBe('75%')
    expect((w.get('#bcp-cpBox-cpCur').element as HTMLElement).style.top).toBe('25%')
    w.unmount()
  })

  it('puts the color gradient over the Alphaslider_BG checkerboard', async () => {
    // jsdom does not parse gradients, so the written value is checked on setProperty.
    const setProperty = vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty')
    const w = mountPicker({ id: 'acp' })
    await nextTick()
    await nextTick()
    const value = setProperty.mock.calls.filter(([name]) => name === 'background-image').at(-1)?.[1]
    expect(value).toContain('linear-gradient(to right, rgba(255, 136, 0, 0), rgb(255, 136, 0))')
    expect(value).toContain('url("data:image/png;base64,')
    setProperty.mockRestore()
    w.unmount()
  })
})
