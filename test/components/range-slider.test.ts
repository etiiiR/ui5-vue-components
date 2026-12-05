import type { Ui5RangeSliderPublicApi } from '../../packages/ui5-vue/src/ui5RangeSlider'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5RangeSlider from '../../packages/ui5-vue/src/Ui5RangeSlider.vue'
import { ui5RangeSliderMetadata } from '../../packages/ui5-vue/src/ui5RangeSliderMetadata'

const apiOf = (wrapper: { vm: unknown }) => wrapper.vm as Ui5RangeSliderPublicApi
const box = (left: number, width: number, top = 0, height = 44) => () => ({ left, right: left + width, width, top, bottom: top + height, height, x: left, y: top, toJSON: () => ({}) })

describe('sap.m.RangeSlider', () => {
  it('renders the RangeSliderRenderer markup with progress, handles, labels and form input', () => {
    const wrapper = mount(Ui5RangeSlider, { props: { id: 'price', range: [25, 75], name: 'price', ariaLabelledBy: ['price-label'] } })

    expect(wrapper.classes()).toEqual(['sapMSlider', 'sapMRangeSlider'])
    expect(wrapper.get('#price-progress').attributes()).toMatchObject({ 'tabindex': '0', 'role': 'slider', 'aria-valuenow': '50', 'aria-valuetext': 'From 25 to 75', 'aria-labelledby': 'price-label price-rangeLabel' })
    expect(wrapper.get('#price-progress').attributes('style')).toBe('left: 25%; right: 25%;')
    expect(wrapper.get('#price-handle1').attributes()).toMatchObject({ 'data-range-val': 'start', 'data-ui5-handle-position': 'start', 'aria-labelledby': 'price-label price-leftHandleLabel', 'title': '25', 'aria-valuenow': '25', 'tabindex': '0', 'style': 'left: 25%;' })
    expect(wrapper.get('#price-handle2').attributes()).toMatchObject({ 'data-range-val': 'end', 'aria-labelledby': 'price-label price-rightHandleLabel', 'aria-valuenow': '75', 'style': 'left: 75%;' })
    expect(wrapper.findAll('.sapUiInvisibleText').map(label => label.text())).toEqual(['Left Handle', 'Right Handle', 'Range'])
    expect(wrapper.findAll('.sapMSliderRangeLabel').map(label => label.text())).toEqual(['0', '100'])
    expect(wrapper.findAll('.sapMSliderRangeLabel')[1]!.attributes('style')).toBe('width: 32px;')
    expect(wrapper.get('#price-input').attributes()).toMatchObject({ name: 'price', value: '25', start: '25', end: '75' })
  })

  it('swaps the handle labels while crossed and marks overlapping handles', async () => {
    const wrapper = mount(Ui5RangeSlider, { props: { id: 'rs', range: [70, 20.5], step: 0.5 } })

    expect(wrapper.get('#rs-handle1').attributes()).toMatchObject({ 'aria-labelledby': 'rs-rightHandleLabel', 'aria-valuenow': '70.0', 'title': '70' })
    expect(wrapper.get('#rs-handle2').attributes('aria-labelledby')).toBe('rs-leftHandleLabel')
    expect(wrapper.get('#rs-progress').attributes()).toMatchObject({ 'aria-valuenow': '49.5', 'aria-valuetext': 'From 70.0 to 20.5', 'style': 'left: 20.5%; right: 30%;' })
    await wrapper.setProps({ range: [40, 40] })
    expect(wrapper.findAll('.sapMSliderHandleOverlap')).toHaveLength(2)
  })

  it('snaps value, value2 and range through the SAP setters', () => {
    const wrapper = mount(Ui5RangeSlider, { props: { min: 10, max: 30, step: 5, value: 12, value2: 29 } })
    const api = apiOf(wrapper)

    expect(api.getRange()).toEqual([10, 30])
    api.setValue(18)
    api.setValue2(4)
    expect(api.getRange()).toEqual([20, 10])
    api.setRange([100, -5])
    expect([api.getValue(), api.getValue2()]).toEqual([30, 10])
    expect(wrapper.emitted('update:range')!.at(-1)).toEqual([[30, 10]])
    expect(api.getMetadata()).toBe(ui5RangeSliderMetadata)
    expect(ui5RangeSliderMetadata.getProperty('value2')?.defaultValue).toBe(100)
  })

  it('moves one handle from a handle and both handles from the progress bar', async () => {
    const wrapper = mount(Ui5RangeSlider, { props: { id: 'k', range: [25, 75] }, attachTo: document.body })
    const api = apiOf(wrapper)

    await wrapper.get('#k-handle1').trigger('keydown', { key: 'ArrowRight' })
    expect(api.getRange()).toEqual([26, 75])
    await wrapper.get('#k-handle2').trigger('keydown', { key: 'PageDown' })
    expect(api.getRange()).toEqual([26, 65])
    await wrapper.get('#k-progress').trigger('keydown', { key: 'ArrowLeft', ctrlKey: true })
    expect(api.getRange()).toEqual([16, 55])
    await wrapper.get('#k-handle2').trigger('keydown', { key: 'Home' })
    expect(api.getRange()).toEqual([16, 0])
    await wrapper.get('#k-handle1').trigger('keydown', { key: 'End' })
    expect(api.getRange()).toEqual([100, 0])
    // Both handles from the progress bar: the offset is clamped so the upper handle stays at max.
    await wrapper.get('#k-progress').trigger('keydown', { key: '+' })
    expect(api.getRange()).toEqual([100, 0])
    expect(wrapper.emitted('change')).toHaveLength(6)
    expect(wrapper.emitted('liveChange')).toHaveLength(6)
    expect((wrapper.emitted('change')!.at(-1)![0] as { parameters: { range: number[] } }).parameters.range).toEqual([100, 0])
    wrapper.unmount()
  })

  it('reverts to the initial focus range on Escape like SAP', async () => {
    const wrapper = mount(Ui5RangeSlider, { props: { id: 'esc', range: [25, 75] } })

    await wrapper.get('#esc-handle1').trigger('keydown', { key: 'ArrowRight' })
    await wrapper.get('#esc-handle1').trigger('keydown', { key: 'Escape' })
    expect(apiOf(wrapper).getRange()).toEqual([0, 100])
  })

  it('drags the nearest handle and fires change on release', async () => {
    const wrapper = mount(Ui5RangeSlider, { props: { id: 'd', range: [25, 75] }, attachTo: document.body })
    Object.defineProperty(wrapper.element, 'getBoundingClientRect', { value: box(0, 100) })
    Object.defineProperty(wrapper.get('#d-handle1').element, 'offsetLeft', { value: 25 })
    Object.defineProperty(wrapper.get('#d-handle2').element, 'offsetLeft', { value: 75 })
    const pointer = (type: string, pageX: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, { button: { value: 0 }, pointerId: { value: 1 }, pageX: { value: pageX }, clientX: { value: pageX } })
      return event
    }

    wrapper.get('#d-inner').element.dispatchEvent(pointer('pointerdown', 90))
    await wrapper.vm.$nextTick()
    expect(apiOf(wrapper).getRange()).toEqual([25, 90])
    expect(wrapper.get('#d-handle2').classes()).toContain('sapMSliderHandlePressed')
    document.dispatchEvent(pointer('pointermove', 80))
    document.dispatchEvent(pointer('pointerup', 80))
    await wrapper.vm.$nextTick()

    expect(apiOf(wrapper).getRange()).toEqual([25, 80])
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('liveChange')!.length).toBeGreaterThanOrEqual(2)
    expect(wrapper.find('.sapMSliderHandlePressed').exists()).toBe(false)
    wrapper.unmount()
  })

  it('marks the tickmarks between the handles active', () => {
    const wrapper = mount(Ui5RangeSlider, { props: { min: 0, max: 10, range: [3, 7], enableTickmarks: true } })

    expect(wrapper.find('.sapMSliderLabels').exists()).toBe(false)
    expect(wrapper.findAll('.sapMSliderTick').map(tick => tick.attributes('data-ui5-active-tickmark'))).toEqual(['false', 'false', 'false', 'true', 'true', 'true', 'true', 'true', 'false', 'false', 'false'])
    expect(wrapper.get('.sapMSliderProgress').classes()).toContain('sapMSliderProgressWithTickmarks')
  })

  it('shows both advanced tooltips and edits the handle a tooltip belongs to', async () => {
    const wrapper = mount(Ui5RangeSlider, { props: { id: 'tt', range: [25, 75], showAdvancedTooltip: true, inputsAsTooltips: true }, attachTo: document.body })
    Object.defineProperty(wrapper.element.parentElement, 'getBoundingClientRect', { value: box(0, 500, 0, 500) })
    expect(wrapper.get('#tt-handle1').attributes('title')).toBeUndefined()

    await wrapper.trigger('mouseover')
    const left = document.getElementById('tt-leftTooltip-input') as HTMLInputElement
    const right = document.getElementById('tt-rightTooltip-input') as HTMLInputElement
    expect([left.value, right.value]).toEqual(['25', '75'])
    expect(document.getElementById('tt-leftTooltip')!.getAttribute('style')).toContain('width: 32px')

    right.value = '10'
    right.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(apiOf(wrapper).getRange()).toEqual([25, 10])
    expect(wrapper.emitted('change')).toHaveLength(1)

    left.value = '500'
    left.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.getElementById('tt-leftTooltip')!.classList).toContain('sapMSliderTooltipErrorState')
    wrapper.unmount()
    expect(document.getElementById('tt-leftTooltip')).toBeNull()
  })
})
