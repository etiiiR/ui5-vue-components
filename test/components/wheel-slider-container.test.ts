import type { Ui5WheelSliderPublicApi } from '../../packages/ui5-vue/src/ui5WheelSlider'
import type { Ui5WheelSliderContainerPublicApi } from '../../packages/ui5-vue/src/ui5WheelSliderContainer'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5WheelSlider from '../../packages/ui5-vue/src/Ui5WheelSlider.vue'
import Ui5WheelSliderContainer from '../../packages/ui5-vue/src/Ui5WheelSliderContainer.vue'
import { ui5WheelSliderContainerMetadata } from '../../packages/ui5-vue/src/ui5WheelSliderContainerMetadata'

describe('sap.m.WheelSliderContainer', () => {
  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5WheelSliderContainer, { props: { id: 'hidden-wheel-container', visible: false } })
    const api = wrapper.vm as unknown as Ui5WheelSliderContainerPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-wheel-container')
    expect(wrapper.find('.sapMWSContainer').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.find('.sapMWSContainer').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMWSContainer').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders the SAP container shell and exposes its public properties', async () => {
    const wrapper = mount(Ui5WheelSliderContainer, { props: { id: 'time-picker', labelText: 'Appointment', width: '32rem', height: '18rem' } })
    const api = wrapper.vm as unknown as Ui5WheelSliderContainerPublicApi

    expect(wrapper.classes()).toContain('sapMWSContainer')
    expect(wrapper.attributes()).toMatchObject({ 'id': 'time-picker', 'aria-label': 'Appointment Time Picker' })
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.attributes('style')).toContain('width: 32rem')
    expect(wrapper.attributes('style')).toContain('height: 18rem')
    expect(api.getMetadata()).toBe(ui5WheelSliderContainerMetadata)
    expect(api.getMetadata().getDefaultAggregationName()).toBe('sliders')
    expect(api.isA('sap.m.WheelSliderContainer')).toBe(true)
    expect(api.isA('sap.ui.core.Control')).toBe(true)
    expect(api.getLabelText()).toBe('Appointment')
    expect(api.setLabelText('Meeting').getWidth()).toBe('32rem')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-label')).toBe('Meeting Time Picker')
  })

  it('supports the sliders aggregation and chainable ManagedObject methods', async () => {
    const wrapper = mount(Ui5WheelSliderContainer)
    const api = wrapper.vm as unknown as Ui5WheelSliderContainerPublicApi
    const first = h('div', { class: 'sapMWS', tabindex: -1 }, 'Hours')
    const second = h('div', { class: 'sapMWS', tabindex: -1 }, 'Minutes')

    api.addSlider(first).insertSlider(second, 0)
    await wrapper.vm.$nextTick()
    expect(api.getSliders()).toEqual([second, first])
    expect(api.indexOfSlider(first)).toBe(1)
    expect(wrapper.text()).toBe('MinutesHours')
    expect(wrapper.emitted('update:sliders')).toHaveLength(2)
    expect(api.removeSlider(0)).toBe(second)
    expect(api.removeAllSliders()).toEqual([first])
    expect(api.destroySliders().getId()).toBe(api.getId())
  })

  it('moves focus among sliders with SAP keyboard navigation and wraps at the ends', async () => {
    const wrapper = mount(Ui5WheelSliderContainer, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5WheelSliderContainerPublicApi
    api.addSlider(h('div', { class: 'sapMWS sapMWSExpanded', tabindex: -1 }, 'Hours'))
      .addSlider(h('div', { class: 'sapMWS', tabindex: -1 }, 'Minutes'))
      .addSlider(h('div', { class: 'sapMWS', tabindex: -1 }, 'Seconds'))
    await wrapper.vm.$nextTick()
    const sliders = wrapper.findAll('.sapMWS')
    const firstSlider = sliders[0]?.element as HTMLElement | undefined
    const preventDefault = vi.fn()

    firstSlider?.focus()
    await wrapper.trigger('keydown', { key: 'ArrowLeft', preventDefault })
    expect(document.activeElement).toBe(sliders[2]?.element)
    // onsapleft/onsapright/onsaphome/onsapend only move focus; they do not prevent the default action.
    expect(preventDefault).not.toHaveBeenCalled()

    firstSlider?.focus()
    await wrapper.trigger('keydown', { key: 'Home', preventDefault })
    expect(document.activeElement).toBe(sliders[0]?.element)
    firstSlider?.focus()
    await wrapper.trigger('keydown', { key: 'End', preventDefault })
    expect(document.activeElement).toBe(sliders[2]?.element)
    wrapper.unmount()
  })

  it('forwards wheel input to the expanded slider and cleans up its resize listener', async () => {
    const addListener = vi.spyOn(window, 'addEventListener')
    const removeListener = vi.spyOn(window, 'removeEventListener')
    const wrapper = mount(Ui5WheelSliderContainer)
    const api = wrapper.vm as unknown as Ui5WheelSliderContainerPublicApi
    api.addSlider(h('div', { class: 'sapMWS sapMWSExpanded', tabindex: -1 }, [h('span', 'Hours')]))
      .addSlider(h('div', { class: 'sapMWS', tabindex: -1 }, [h('span', 'Minutes')]))
    await wrapper.vm.$nextTick()
    const slider = wrapper.get('.sapMWS').element
    const preventForwarded = vi.fn((event: Event) => event.preventDefault())
    slider.addEventListener('wheel', preventForwarded)
    const wheel = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 120 })
    wrapper.findAll('span')[1]?.element.dispatchEvent(wheel)

    expect(preventForwarded).toHaveBeenCalledOnce()
    expect(wheel.defaultPrevented).toBe(true)
    expect(addListener).toHaveBeenCalledWith('resize', expect.any(Function))
    wrapper.unmount()
    expect(removeListener).toHaveBeenCalledWith('resize', expect.any(Function))
    addListener.mockRestore()
    removeListener.mockRestore()
  })

  it('keeps only one expanded slider and renders the label tag on non-desktop devices', async () => {
    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 })
    const wrapper = mount(Ui5WheelSliderContainer, {
      slots: {
        default: () => [
          h(Ui5WheelSlider, { label: 'Hours', items: [{ key: '1', text: '1' }], isExpanded: true }),
          h(Ui5WheelSlider, { label: 'Minutes', items: [{ key: '1', text: '1' }], isExpanded: true }),
        ],
      },
    })
    const sliders = wrapper.findAllComponents(Ui5WheelSlider)
    const secondApi = sliders[1]?.vm as unknown as Ui5WheelSliderPublicApi
    const firstApi = sliders[0]?.vm as unknown as Ui5WheelSliderPublicApi

    firstApi.setIsExpanded(false).setIsExpanded(true)
    await wrapper.vm.$nextTick()
    expect(firstApi.getIsExpanded()).toBe(true)
    expect(secondApi.getIsExpanded()).toBe(false)
    expect(wrapper.find('.sapMWSContainerLabel').exists()).toBe(true)
    wrapper.unmount()
    userAgent.mockRestore()
    Reflect.deleteProperty(navigator, 'maxTouchPoints')
  })

  it('renders sliders in reverse order for RTL, prevents text selection and has no label tag on desktop', () => {
    document.documentElement.dir = 'rtl'
    const wrapper = mount(Ui5WheelSliderContainer, { slots: { default: () => [h('div', { class: 'sapMWS' }, 'Hours'), h('div', { class: 'sapMWS' }, 'Minutes')] } })
    expect(wrapper.findAll('.sapMWS').map(slider => slider.text())).toEqual(['Minutes', 'Hours'])
    const selectStart = new Event('selectstart', { cancelable: true })
    wrapper.element.dispatchEvent(selectStart)
    expect(selectStart.defaultPrevented).toBe(true)
    expect(wrapper.find('.sapMWSContainerLabel').exists()).toBe(false)
    document.documentElement.dir = ''
  })
})
