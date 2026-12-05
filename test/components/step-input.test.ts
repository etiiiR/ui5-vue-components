import type { Ui5StepInputPublicApi } from '../../packages/ui5-vue/src/ui5StepInput'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { ui5StepInputMetadata } from '../../packages/ui5-vue/src/ui5StepInput'
import Ui5StepInput from '../../packages/ui5-vue/src/Ui5StepInput.vue'

describe('ui5StepInput', () => {
  it('renders SAP control classes, numeric text input and default step buttons', async () => {
    const wrapper = mount(Ui5StepInput, { props: { id: 'quantity' } })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMStepInput')
    expect(wrapper.find('input').element.value).toBe('0')
    expect(wrapper.find('#quantity-decrementBtn').exists()).toBe(true)
    expect(wrapper.find('#quantity-incrementBtn').exists()).toBe(true)
  })

  it('increments/decrements with step, respects min/max and emits the SAP change parameter', async () => {
    const wrapper = mount(Ui5StepInput, { props: { value: 2, step: 0.5, min: 1, max: 3, displayValuePrecision: 1 } })
    const api = wrapper.vm as unknown as Ui5StepInputPublicApi
    api.increment()
    expect(api.getValue()).toBe(2.5)
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2.5])
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ type: 'change', parameters: { value: '2.5' } })
    api.increment(2)
    expect(api.getValue()).toBe(3)
    api.decrement(20)
    expect(api.getValue()).toBe(1)
  })

  it('uses arrow and page keys and keeps them out of native input behavior', async () => {
    const wrapper = mount(Ui5StepInput, { props: { value: 3, step: 0.5, largerStep: 4 } })
    const input = wrapper.find('input')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect((wrapper.vm as unknown as Ui5StepInputPublicApi).getValue()).toBe(3.5)
    await input.trigger('keydown', { key: 'PageDown' })
    expect((wrapper.vm as unknown as Ui5StepInputPublicApi).getValue()).toBe(1.5)
  })

  it('matches UI5 modified arrow-key stepping and boundary jumps', async () => {
    const wrapper = mount(Ui5StepInput, { props: { value: 3, step: 0.5, largerStep: 4, min: 0, max: 10 } })
    const input = wrapper.find('input')
    const api = wrapper.vm as unknown as Ui5StepInputPublicApi

    await input.trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    expect(api.getValue()).toBe(5)
    await input.trigger('keydown', { key: 'ArrowUp', ctrlKey: true, shiftKey: true })
    expect(api.getValue()).toBe(10)
    await input.trigger('keydown', { key: 'ArrowDown', metaKey: true, shiftKey: true })
    expect(api.getValue()).toBe(0)
    expect(wrapper.emitted('change')).toHaveLength(3)
    wrapper.unmount()
  })

  it('leaves modified arrow keys untouched when disabled or non-editable', () => {
    for (const props of [{ enabled: false }, { editable: false }]) {
      const wrapper = mount(Ui5StepInput, { props: { value: 3, max: 10, ...props } })
      const input = wrapper.get('input').element
      const api = wrapper.vm as unknown as Ui5StepInputPublicApi
      const event = new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true, cancelable: true })

      input.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
      expect(api.getValue()).toBe(3)
      wrapper.unmount()
    }
  })

  it('folds integer values to the next step multiple in Multiple mode', () => {
    const wrapper = mount(Ui5StepInput, { props: { value: 3, step: 5, stepMode: 'Multiple' } })
    const api = wrapper.vm as unknown as Ui5StepInputPublicApi
    api.increment()
    expect(api.getValue()).toBe(5)
  })

  it('supports public value, focus and metadata APIs plus editable/disabled states', async () => {
    const wrapper = mount(Ui5StepInput, { attachTo: document.body, props: { id: 'editable-quantity', value: 4, editable: false } })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as Ui5StepInputPublicApi & { getMetadata: () => { getName: () => string } }
    expect(api.getId()).toBe('editable-quantity')
    expect(api.getValue()).toBe(4)
    expect(api.getMetadata().getName()).toBe('sap.m.StepInput')
    expect(wrapper.find('#editable-quantity-incrementBtn').exists()).toBe(false)
    api.setValue(8)
    expect(api.getValue()).toBe(8)
    api.focus()
    expect(document.activeElement).toBe(wrapper.find('input').element)
    wrapper.unmount()
  })

  it('does not emit model updates when setValue receives the current value', () => {
    const wrapper = mount(Ui5StepInput, { props: { value: 4 } })
    const api = wrapper.vm as unknown as Ui5StepInputPublicApi

    expect(api.setValue(4).getValue()).toBe(4)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:value')).toBeUndefined()

    api.setValue(5)
    expect(wrapper.emitted('update:modelValue')).toEqual([[5]])
    expect(wrapper.emitted('update:value')).toEqual([[5]])
    wrapper.unmount()
  })

  it('delegates focus, label and accessibility APIs to the NumericInput surface', () => {
    const wrapper = mount(Ui5StepInput, { attachTo: document.body, props: { id: 'quantity', value: 4 } })
    const api = wrapper.vm as unknown as Ui5StepInputPublicApi
    const input = wrapper.get('input').element

    expect(input.id).toBe('quantity-input-inner')
    expect(api.getFocusDomRef()).toBe(input)
    expect(api.getIdForLabel()).toBe(input.id)
    expect(api.getAccessibilityInfo()).toEqual({
      type: 'Spin button',
      description: '4',
      focusable: true,
      enabled: true,
      editable: true,
    })

    api.focus()
    expect(document.activeElement).toBe(input)
    wrapper.unmount()
  })

  it('applies imperative range and stepping setters immediately', () => {
    const wrapper = mount(Ui5StepInput, { props: { value: 3 } })
    const api = wrapper.vm as unknown as Ui5StepInputPublicApi

    api.setMin(1).setMax(5).setStep(0.5).setLargerStep(2)
    expect(api.getMin()).toBe(1)
    expect(api.getMax()).toBe(5)
    expect(api.getStep()).toBe(0.5)
    expect(api.getLargerStep()).toBe(2)
    api.increment()
    expect(api.getValue()).toBe(3.5)
    api.setStepMode('Multiple').setStep(5)
    expect(api.getStepMode()).toBe('Multiple')
    api.increment()
    expect(api.getValue()).toBe(5)
    expect(wrapper.emitted('update:min')).toEqual([[1]])
    expect(wrapper.emitted('update:max')).toEqual([[5]])
    expect(wrapper.emitted('update:stepMode')).toEqual([['Multiple']])

    wrapper.unmount()
  })

  it('exposes the full SAPUI5 1.153 API with runtime defaults and re-rendering imperative setters', async () => {
    const wrapper = mount(Ui5StepInput)
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    expect(ui5StepInputMetadata.getAllPublicMethods().filter(method => typeof api[method] !== 'function')).toEqual([])
    expect([api.getName!(), api.getPlaceholder!(), api.getDescription!(), api.getFieldWidth!(), api.getTextAlign!(), api.getValidationMode!()]).toEqual(['', '', '', '50%', 'End', 'FocusOut'])
    api.setEnabled!(false)
    api.setPlaceholder!('Quantity')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('input').attributes('disabled')).toBeDefined()
    expect(wrapper.find('input').attributes('placeholder')).toBe('Quantity')
    expect(wrapper.html()).toContain('sapMStepInputReadOnly')
    await wrapper.setProps({ placeholder: 'From parent' })
    expect(api.getPlaceholder!()).toBe('From parent')
    expect(api.getEnabled!()).toBe(false)
  })

  it('renders the SAP NumericInput spinbutton ARIA and non-tabbable step icons', async () => {
    const wrapper = mount(Ui5StepInput, { props: { id: 'qty', value: 3, min: 1, max: 5, description: 'kg', valueState: 'Error' }, attachTo: document.body })
    await nextTick()
    await nextTick()

    expect(wrapper.classes()).toEqual(['sapMStepInput', 'sapMStepInput-CTX', 'sapMStepInputError'])
    expect(wrapper.get('#qty-input').attributes('role')).toBeUndefined()
    expect(wrapper.get('#qty-input-inner').attributes()).toMatchObject({ 'role': 'spinbutton', 'aria-valuenow': '3', 'aria-valuetext': '3', 'aria-valuemin': '1', 'aria-valuemax': '5', 'aria-labelledby': 'qty-input-descr' })
    expect(wrapper.get('#qty-input-inner').attributes('aria-describedby')).toContain('qty-input-descr')
    expect(wrapper.get('#qty-decrementBtn').attributes()).toMatchObject({ 'tabindex': '-1', 'role': 'presentation', 'aria-hidden': 'true', 'aria-label': 'Decrease' })
    expect(wrapper.get('#qty-decrementBtn .sapUiIconTitle').attributes('title')).toBe('Decrease')
    await wrapper.setProps({ editable: false })
    expect(wrapper.classes()).toContain('sapMStepInputNotEditable')
    expect(wrapper.get('#qty-input-inner').attributes('aria-readonly')).toBe('true')
    wrapper.unmount()
  })
})
