import type { Ui5ProgressIndicatorPublicApi } from '../../packages/ui5-vue/src/ui5ProgressIndicator'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ProgressIndicator from '../../packages/ui5-vue/src/Ui5ProgressIndicator.vue'
import { ui5ProgressIndicatorMetadata } from '../../packages/ui5-vue/src/ui5ProgressIndicatorMetadata'

describe('ui5ProgressIndicator', () => {
  it('renders progress semantics, sizing, value and neutral state', () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { id: 'progress', percentValue: 35, displayValue: 'Working' } })
    expect(wrapper.attributes('role')).toBe('progressbar')
    expect(wrapper.attributes('aria-valuenow')).toBe('35')
    expect(wrapper.attributes('aria-valuetext')).toBe('Working')
    expect(wrapper.find('.sapMPIBar').attributes('style')).toContain('flex-basis: 35%')
    expect(wrapper.find('.sapMPIBar').classes()).toContain('sapMPIBarNeutral')
    expect(wrapper.find('.sapMPITextLeft').text()).toBe('Working')
    expect(wrapper.find('.sapMPITextRight').text()).toBe('Working')
  })

  it('clamps percentage and switches text sides after the halfway point', () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { percentValue: 105, displayValue: 'Done' } })
    expect(wrapper.attributes('aria-valuenow')).toBe('100')
    expect(wrapper.classes()).toContain('sapMPIValueMax')
    expect(wrapper.classes()).toContain('sapMPIValueGreaterHalf')
    expect(wrapper.classes()).toContain('sapMPIValueGreaterHalf')
  })

  it('matches SAP percent validation and keeps enabled display-only controls programmatically focusable', async () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { percentValue: 40, displayOnly: true } })
    const api = wrapper.vm as unknown as Ui5ProgressIndicatorPublicApi

    expect(wrapper.attributes('tabindex')).toBe('-1')
    api.setPercentValue(Number.NaN)
    await wrapper.vm.$nextTick()
    expect(api.getPercentValue()).toBe(40)
    expect(wrapper.emitted('update:percentValue')).toBeUndefined()

    api.setPercentValue(Number.POSITIVE_INFINITY)
    await wrapper.vm.$nextTick()
    expect(api.getPercentValue()).toBe(100)
    api.setPercentValue(Number.NEGATIVE_INFINITY)
    await wrapper.vm.$nextTick()
    expect(api.getPercentValue()).toBe(0)
  })

  it('applies SAP percent normalization to initial and controlled Vue props', async () => {
    const initial = mount(Ui5ProgressIndicator, { props: { percentValue: Number.NaN } })
    expect(initial.attributes('aria-valuenow')).toBe('0')

    const controlled = mount(Ui5ProgressIndicator, { props: { percentValue: 42 } })
    const api = controlled.vm as unknown as Ui5ProgressIndicatorPublicApi
    await controlled.setProps({ percentValue: Number.NaN })
    expect(api.getPercentValue()).toBe(42)
    expect(controlled.attributes('aria-valuenow')).toBe('42')
    await controlled.setProps({ percentValue: 86 })
    expect(api.getPercentValue()).toBe(86)
    expect(controlled.attributes('aria-valuenow')).toBe('86')
  })

  it('applies semantic states, display-only and hidden-value behavior', () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { state: 'Error', displayOnly: true, showValue: false, enabled: false } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMPIBarDisabled', 'sapMPIDisplayOnly', 'sapMPINoValue']))
    expect(wrapper.find('.sapMPIBar').classes()).toContain('sapMPIBarNeutral')
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.find('.sapMPITextRight').text()).toBe('')
  })

  it('exposes fluent value/state methods and v-model updates', async () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { percentValue: 20 } })
    const api = wrapper.vm as unknown as { setPercentValue: (value: number) => unknown, setState: (value: 'Success') => unknown, getPercentValue: () => number, getState: () => string }
    api.setPercentValue(60)
    api.setState('Success')
    await wrapper.vm.$nextTick()
    expect(api.getPercentValue()).toBe(60)
    expect(api.getState()).toBe('Success')
    expect(wrapper.emitted('update:percentValue')?.[0]).toEqual([60])
    expect(wrapper.emitted('update:state')?.[0]).toEqual(['Success'])
    expect(wrapper.find('.sapMPIBar').classes()).toContain('sapMPIBarPositive')
    expect(wrapper.find('.sapMPIBar').attributes('style')).toContain('transition-duration: 800ms')
  })

  it('exposes metadata, full property getters/setters and accessibility information', async () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { id: 'progress-api' } })
    const api = wrapper.vm as unknown as Ui5ProgressIndicatorPublicApi

    expect(api.getMetadata()).toBe(ui5ProgressIndicatorMetadata)
    expect(api.isA('sap.m.ProgressIndicator')).toBe(true)
    expect(api.getWidth()).toBe('100%')
    api.setWidth('18rem').setHeight('2rem').setTextDirection('RTL').setDisplayOnly(true).setDisplayAnimation(false).setEnabled(false)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('width')).toBe('18rem')
    expect(api.getProperty('height')).toBe('2rem')
    expect(api.getWidth()).toBe('18rem')
    expect(wrapper.attributes('style')).toContain('width: 18rem')
    expect(wrapper.attributes('style')).toContain('height: 2rem')
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.emitted('update:width')).toEqual([['18rem']])
    expect(wrapper.emitted('update:displayAnimation')).toEqual([[false]])
    expect(api.getFocusDomRef()).toBe(wrapper.element)
    expect(api.getAccessibilityInfo()).toEqual({ role: 'progressbar', type: 'Progress Indicator', description: 'Progress 0%' })

    await wrapper.setProps({ width: '24rem' })
    expect(api.getWidth()).toBe('24rem')
    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    expect(api.getVisible()).toBe(false)
  })

  it('supports mutable ARIA label and description associations', async () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { ariaLabelledBy: ['initial-label'] } })
    const api = wrapper.vm as unknown as Ui5ProgressIndicatorPublicApi
    const describedBy = { getId: () => 'help-text' }

    api.addAriaLabelledBy('second-label').addAriaDescribedBy(describedBy)
    await wrapper.vm.$nextTick()
    expect(api.getAriaLabelledBy()).toEqual(['initial-label', 'second-label'])
    expect(api.getAriaDescribedBy()).toEqual(['help-text'])
    expect(wrapper.attributes('aria-labelledby')).toBe('initial-label second-label')
    expect(wrapper.attributes('aria-describedby')).toBe('help-text')
    expect(api.removeAriaLabelledBy('initial-label')).toBe('initial-label')
    expect(api.removeAllAriaDescribedBy()).toEqual(['help-text'])
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBe('second-label')
    expect(wrapper.attributes('aria-describedby')).toBeUndefined()
  })

  it('supports inherited tooltip and layoutData aggregations', async () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { tooltip: 'Progress details', layoutData: { width: 'auto' } } })
    const api = wrapper.vm as unknown as Ui5ProgressIndicatorPublicApi
    const tooltip = { getText: () => 'Calculated progress' }

    expect(api.getTooltip_AsString()).toBe('Progress details')
    expect(api.getTooltip_Text()).toBe('Progress details')
    api.setAggregation('tooltip', tooltip).setAggregation('layoutData', { width: '20rem' })
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getTooltip_Text()).toBe('Calculated progress')
    expect(api.getAggregation('layoutData')).toEqual({ width: '20rem' })
    expect(wrapper.attributes('title')).toBeUndefined()
    api.destroyAggregation('tooltip').destroyLayoutData()
    expect(api.getTooltip()).toBeNull()
    expect(api.getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip], [null]])
  })

  it('opens the value popover for truncated text and closes it from the icon', async () => {
    const wrapper = mount(Ui5ProgressIndicator, { attachTo: document.body, props: { id: 'truncated-progress', percentValue: 75, displayValue: 'A long progress description' } })
    const text = wrapper.get('.sapMPITextLeft').element as HTMLElement
    Object.defineProperty(text, 'offsetWidth', { configurable: true, value: 40 })
    Object.defineProperty(text, 'scrollWidth', { configurable: true, value: 180 })

    await wrapper.setProps({ displayValue: 'A longer progress description' })
    expect(wrapper.classes()).toContain('sapMPIHoverable')
    await wrapper.trigger('click')
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('#truncated-progress-popover')?.textContent).toContain('A longer progress description')

    document.body.querySelector<HTMLButtonElement>('#truncated-progress-popover .sapMPIPopoverClose')?.click()
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('#truncated-progress-popover')).toBeNull()
    wrapper.unmount()
  })
})
