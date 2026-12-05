import type { Ui5SliderPublicApi } from '../../packages/ui5-vue/src/ui5Slider'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Slider from '../../packages/ui5-vue/src/Ui5Slider.vue'
import { ui5SliderMetadata } from '../../packages/ui5-vue/src/ui5SliderMetadata'
import Ui5SliderTooltipBase from '../../packages/ui5-vue/src/Ui5SliderTooltipBase.vue'

describe('sap.m.Slider', () => {
  it('renders the SAP slider track, progress and accessible value handle', () => {
    const wrapper = mount(Ui5Slider, { props: { id: 'volume', min: 0, max: 80, value: 20, ariaLabelledBy: ['volume-label'] } })

    expect(wrapper.classes()).toContain('sapMSlider')
    expect(wrapper.get('#volume-inner').classes()).toContain('sapMSliderInner')
    expect(wrapper.get('#volume-progress').attributes('style')).toContain('25%')
    expect(wrapper.get('#volume-handle').attributes()).toMatchObject({ 'role': 'slider', 'aria-valuemin': '0', 'aria-valuemax': '80', 'aria-valuenow': '20', 'aria-labelledby': 'volume-label volume-handle-label', 'title': '20' })
    expect(wrapper.get('#volume-handle-label').text()).toBe('Slider Handle')
    expect(wrapper.get('#volume-handle').attributes('aria-disabled')).toBeUndefined()
    expect(wrapper.attributes('title')).toBeUndefined()
  })

  it('renders the value tooltip on the root only when UI5 tooltip behavior is enabled', async () => {
    const wrapper = mount(Ui5Slider, { props: { value: 15, tooltip: 'Value {0}' } })

    expect(wrapper.attributes('title')).toBe('Value {0}')
    await wrapper.setProps({ showHandleTooltip: false })
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(wrapper.get('.sapMSliderHandle').attributes('title')).toBeUndefined()
  })

  it('snaps values to step intervals and clamps them to min/max', async () => {
    const wrapper = mount(Ui5Slider, { props: { min: 10, max: 30, step: 5, value: 12 } })
    const api = wrapper.vm as unknown as Ui5SliderPublicApi

    expect(api.getValue()).toBe(10)
    api.setValue(18)
    expect(api.getValue()).toBe(20)
    api.setValue(100)
    expect(api.getValue()).toBe(30)
    expect(wrapper.emitted('update:value')).toEqual([[20], [30]])
  })

  it('fires liveChange and change for keyboard increments', async () => {
    const wrapper = mount(Ui5Slider, { props: { value: 10, step: 2 } })

    await wrapper.get('.sapMSliderHandle').trigger('keydown', { key: 'ArrowRight' })

    expect(wrapper.emitted('update:value')).toEqual([[12]])
    expect(wrapper.emitted('liveChange')).toHaveLength(1)
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect((wrapper.emitted('change')![0]![0] as { parameters: { value: number } }).parameters.value).toBe(12)
  })

  it('updates through pointer interaction and fires change after the gesture', async () => {
    const wrapper = mount(Ui5Slider, { attachTo: document.body })
    Object.defineProperty(wrapper.element, 'getBoundingClientRect', { value: () => ({ left: 0, right: 100, width: 100, top: 0, bottom: 44, height: 44, x: 0, y: 0, toJSON: () => ({}) }) })
    const pointer = (type: string, pageX: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, { button: { value: 0 }, pointerId: { value: 1 }, pageX: { value: pageX } })
      return event
    }

    wrapper.get('.sapMSliderInner').element.dispatchEvent(pointer('pointerdown', 40))
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMSliderInner').classes()).toContain('sapMSliderPressed')
    document.dispatchEvent(pointer('pointermove', 55))
    document.dispatchEvent(pointer('pointerup', 55))
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('liveChange')).toHaveLength(2)
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect((wrapper.vm as unknown as Ui5SliderPublicApi).getValue()).toBe(55)
    expect(wrapper.get('.sapMSliderInner').classes()).not.toContain('sapMSliderPressed')
    wrapper.unmount()
  })

  it('handles SAP keyboard steps, long steps, home/end and escape', async () => {
    const wrapper = mount(Ui5Slider, { props: { value: 35 }, attachTo: document.body })
    const handle = wrapper.get('.sapMSliderHandle')
    const api = wrapper.vm as unknown as Ui5SliderPublicApi

    await handle.trigger('focusin')
    await handle.trigger('keydown', { key: 'PageUp' })
    expect(api.getValue()).toBe(45)
    await handle.trigger('keydown', { key: 'ArrowLeft', ctrlKey: true })
    expect(api.getValue()).toBe(35)
    await handle.trigger('keydown', { key: 'End' })
    expect(api.getValue()).toBe(100)
    await handle.trigger('keydown', { key: 'Home' })
    expect(api.getValue()).toBe(0)
    await handle.trigger('keydown', { key: '+' })
    expect(api.getValue()).toBe(1)
    expect(wrapper.emitted('change')).toHaveLength(5)
    await handle.trigger('keydown', { key: 'Escape' })
    expect(api.getValue()).toBe(35)
    expect(wrapper.emitted('change')).toHaveLength(5)
    wrapper.unmount()
  })

  it('exposes property methods, enabled state and metadata', async () => {
    const wrapper = mount(Ui5Slider, { props: { id: 'api-slider' } })
    const api = wrapper.vm as unknown as Ui5SliderPublicApi

    api.setMin(20).setMax(60).setStep(10).setEnabled(false).setValue(45)
    await wrapper.vm.$nextTick()
    expect(api.getValue()).toBe(50)
    expect(api.getEnabled()).toBe(false)
    expect(wrapper.get('.sapMSlider').classes()).toContain('sapMSliderDisabled')
    expect(wrapper.get('#api-slider-handle').attributes('tabindex')).toBeUndefined()
    expect(api.getMetadata()).toBe(ui5SliderMetadata)
    expect(api.isA(['sap.m.Slider', 'sap.ui.core.Control'])).toBe(true)
    expect(ui5SliderMetadata.getProperty('step')?.defaultValue).toBe(1)
    expect(ui5SliderMetadata.getEvent('liveChange')?.parameters?.value?.type).toBe('float')
  })

  it('renders named form input and the ResponsiveScale tickmarks with labels', () => {
    const wrapper = mount(Ui5Slider, { props: { name: 'sound', value: 3, max: 10, enableTickmarks: true, scale: { tickmarksBetweenLabels: 2 } } })

    expect(wrapper.get('input[name="sound"]').attributes('value')).toBe('3')
    const items = wrapper.findAll('.sapMSliderTickmarks > li')
    expect(items).toHaveLength(17)
    expect(wrapper.findAll('.sapMSliderLabel').map(label => label.text())).toEqual(['0', '2', '4', '6', '8', '10'])
    expect(wrapper.findAll('.sapMSliderTick').map(tick => tick.attributes('data-ui5-active-tickmark'))).toEqual(['true', 'true', 'true', 'true', 'false', 'false', 'false', 'false', 'false', 'false', 'false'])
    expect(wrapper.get('.sapMSliderTick').attributes('style')).toContain('width: 10%')
    expect(wrapper.get('.sapMSliderProgress').classes()).toContain('sapMSliderProgressWithTickmarks')
    wrapper.unmount()

    const hidden = mount(Ui5Slider, { props: { id: 'hidden-slider', visible: false } })
    expect(hidden.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
  })

  it('opens the advanced tooltip and validates edited tooltip values', async () => {
    const wrapper = mount(Ui5Slider, { props: { id: 'adv', value: 35, showAdvancedTooltip: true, inputsAsTooltips: true }, attachTo: document.body })
    // jsdom has no layout: give the scrollable parent a height so the slider counts as scrolled into view.
    Object.defineProperty(wrapper.element.parentElement, 'getBoundingClientRect', { value: () => ({ left: 0, right: 500, width: 500, top: 0, bottom: 500, height: 500, x: 0, y: 0, toJSON: () => ({}) }) })
    expect(wrapper.get('#adv-handle').attributes()).toMatchObject({ 'aria-keyshortcuts': 'F2', 'aria-describedby': 'adv-input-tooltip' })
    expect(wrapper.get('#adv-handle').attributes('title')).toBeUndefined()

    await wrapper.trigger('mouseover')
    const input = document.getElementById('adv-leftTooltip-input') as HTMLInputElement
    expect(input.value).toBe('35')
    expect(document.getElementById('adv-leftTooltip')!.getAttribute('style')).toContain('width: 32px')

    input.value = '500'
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.getElementById('adv-leftTooltip')!.classList).toContain('sapMSliderTooltipErrorState')
    expect(document.getElementById('adv-leftTooltip-message')).not.toBeNull()

    input.value = '62'
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect((wrapper.vm as unknown as Ui5SliderPublicApi).getValue()).toBe(62)
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(document.getElementById('adv-leftTooltip-message')).toBeNull()
    wrapper.unmount()
    expect(document.getElementById('adv-leftTooltip')).toBeNull()
  })

  it('renders customTooltips, drives their value and uses their getLabel', async () => {
    const wrapper = mount(Ui5Slider, {
      props: { id: 'custom', value: 35, showAdvancedTooltip: true },
      slots: { customTooltips: () => h(Ui5SliderTooltipBase, { id: 'custom-tip', getLabel: (value: number | string) => `${value} %` }, { default: ({ value }: { value: number }) => h('span', `${value} %`) }) },
      attachTo: document.body,
    })
    Object.defineProperty(wrapper.element.parentElement, 'getBoundingClientRect', { value: () => ({ left: 0, right: 500, width: 500, top: 0, bottom: 500, height: 500, x: 0, y: 0, toJSON: () => ({}) }) })

    await wrapper.trigger('mouseover')
    expect(document.getElementById('custom-tip')!.textContent).toBe('35 %')
    expect(document.getElementById('custom-leftTooltip')).toBeNull()
    await wrapper.get('.sapMSliderHandle').trigger('keydown', { key: 'ArrowRight' })
    expect(document.getElementById('custom-tip')!.textContent).toBe('36 %')
    expect(wrapper.get('.sapMSliderHandle').attributes()).toMatchObject({ 'aria-valuenow': '36', 'aria-valuetext': '36 %' })
    wrapper.unmount()
  })
})
