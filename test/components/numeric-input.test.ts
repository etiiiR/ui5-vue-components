import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5NumericInput from '../../packages/ui5-vue/src/Ui5NumericInput.vue'

describe('sap.m.NumericInput', () => {
  it('formats numbers without the StepInput buttons and supports keyboard stepping', async () => {
    const wrapper = mount(Ui5NumericInput, { props: { value: 1234.5, displayValuePrecision: 2, step: 0.25 } })
    const input = wrapper.get('input')
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.NumericInput')
    expect(wrapper.classes()).toContain('sapMNumericInput')
    expect(wrapper.find('.sapUiIcon').exists()).toBe(false)
    expect(input.element.value).toBe('1,234.50')

    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(input.element.value).toBe('1,234.75')
    expect(wrapper.emitted('update:value')).toEqual([[1234.75]])
  })

  it('derives the initial value from the bounds and parses grouped numbers', async () => {
    const wrapper = mount(Ui5NumericInput, { props: { min: 5, max: 1300 } })
    const input = wrapper.get('input')
    expect(input.element.value).toBe('5')
    await input.setValue('1,234')
    expect(wrapper.vm.getValue()).toBe(1234)
    expect(wrapper.emitted('update:value')).toEqual([[1234]])
  })
})
