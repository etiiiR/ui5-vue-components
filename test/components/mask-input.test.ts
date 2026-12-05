import type { Ui5MaskInputPublicApi } from '../../packages/ui5-vue/src/ui5MaskInput'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { formatUi5MaskValue, normalizeUi5MaskValue, tokenizeUi5Mask } from '../../packages/ui5-vue/src/ui5MaskInput'
import Ui5MaskInput from '../../packages/ui5-vue/src/Ui5MaskInput.vue'

describe('sap.m.MaskInput', () => {
  it('formats mask literals, placeholder positions, escaped rules, and default/custom character rules', () => {
    expect(formatUi5MaskValue('', '99-99', [], '_', true)).toBe('__-__')
    expect(normalizeUi5MaskValue('12-3_', '99-99', [], '_')).toBe('12-3')
    expect(normalizeUi5MaskValue('12/34', '99-99', [], '_')).toBe('12-34')
    expect(normalizeUi5MaskValue('Az-12', 'aa-99', [], '_')).toBe('Az-12')
    expect(normalizeUi5MaskValue('g1Z', '^a9', [], '_')).toBe('a1')
    expect(tokenizeUi5Mask('X9', [{ maskFormatSymbol: 'X', regex: '[A-F]' }, { maskFormatSymbol: '9', regex: '[0-9]' }])).toHaveLength(2)
  })

  it('fills rule positions on keypress, reverts with Backspace and commits the masked value on Enter', async () => {
    const wrapper = mount(Ui5MaskInput, { props: { id: 'serial', mask: '99-99', placeholderSymbol: '_', modelValue: '' }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5MaskInputPublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    const keypress = (char: string) => input.dispatchEvent(new KeyboardEvent('keypress', { key: char, bubbles: true, cancelable: true }))
    input.focus()
    await wrapper.get('input').trigger('focus')
    expect(input.value).toBe('__-__')
    expect(wrapper.get('input').attributes()).toMatchObject({ 'aria-roledescription': 'Masked Edit', 'aria-description': '__-__' })

    input.setSelectionRange(0, 0)
    keypress('1')
    keypress('x')
    keypress('2')
    keypress('3')
    expect(input.value).toBe('12-3_')
    expect(input.selectionStart).toBe(4)
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ type: 'liveChange', parameters: { value: '12-3_', previousValue: '12-__' } })

    await wrapper.get('input').trigger('keydown', { key: 'Backspace' })
    expect(input.value).toBe('12-__')
    expect(input.selectionStart).toBe(3)

    keypress('4')
    await wrapper.get('input').trigger('keydown', { key: 'Enter' })
    expect(api.getValue()).toBe('12-4_')
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toBe('12-4_')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['12-4_'])
    expect(wrapper.emitted('submit')?.at(-1)?.[0]).toMatchObject({ type: 'submit', parameters: { value: '12-4_' } })
    expect(api.getMask()).toBe('99-99')
    expect(api.isA(['sap.m.MaskInput', 'sap.m.InputBase'])).toBe(true)
    expect(api.getMetadata().getName()).toBe('sap.m.MaskInput')
    wrapper.unmount()
  })

  it('clears an untouched mask on focusout and restores the last value on Escape', async () => {
    const wrapper = mount(Ui5MaskInput, { props: { mask: '99-99', modelValue: '' }, attachTo: document.body })
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()
    await wrapper.get('input').trigger('focus')
    expect(input.value).toBe('__-__')
    // MaskEnabler#_positionCaret moves the caret to the first placeholder after the browser delay.
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(input.selectionStart).toBe(0)
    input.dispatchEvent(new KeyboardEvent('keypress', { key: '7', bubbles: true, cancelable: true }))
    expect(input.value).toBe('7_-__')
    await wrapper.get('input').trigger('keydown', { key: 'Escape' })
    expect(input.value).toBe('')

    await wrapper.get('input').trigger('focus')
    input.dispatchEvent(new FocusEvent('blur'))
    expect(input.value).toBe('')
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('exposes rule aggregation mutations and applies rules when the value is set', async () => {
    const wrapper = mount(Ui5MaskInput, { props: { mask: 'X9', value: '', rules: [{ maskFormatSymbol: 'X', regex: '[A-F]' }] }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5MaskInputPublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    expect(api.getRules().map(rule => rule.maskFormatSymbol)).toEqual(['a', '9', 'X'])
    api.setValue('g2')
    await wrapper.vm.$nextTick()
    // SAP shows the value as set and applies the mask when the field is focused.
    expect([api.getValue(), input.value]).toEqual(['g2', 'g2'])
    await wrapper.get('input').trigger('focus')
    expect(input.value).toBe('__')
    api.addRule({ maskFormatSymbol: 'X', regex: '[a-f]' })
    expect(api.getRules().find(rule => rule.maskFormatSymbol === 'X')?.regex).toBe('[a-f]')
    api.addRule({ maskFormatSymbol: 'Z', regex: '[_]' })
    expect(api.getRules().some(rule => rule.maskFormatSymbol === 'Z')).toBe(false)
    expect(api.removeRule(0)?.maskFormatSymbol).toBe('a')
    expect(api.removeAllRules().map(rule => rule.maskFormatSymbol)).toEqual(['9', 'X'])
    wrapper.unmount()
  })
})
