import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5TimePicker from '../../packages/ui5-vue/src/Ui5TimePicker.vue'
import {
  createUi5TimePickerMask,
  getUi5TimePickerDayPeriod,
  getUi5TimePickerPattern,
  normalizeUi5TimePickerValue,
  withUi5TimePickerDigitRule,
} from '../../packages/ui5-vue/src/ui5TimePickerMask'

function normalize(value: string, displayFormat: string, locale?: string, support2400 = false) {
  const { mask, rules } = createUi5TimePickerMask(displayFormat, locale)
  return normalizeUi5TimePickerValue(value, displayFormat, mask, rules, '-', locale, support2400)
}

describe('sap.m.TimePicker semantic mask helper', () => {
  it('resolves UI5 time styles to CLDR patterns and keeps custom patterns', () => {
    expect(getUi5TimePickerPattern('HH:mm')).toBe('HH:mm')
    expect(getUi5TimePickerPattern('medium')).toBe('HH:mm:ss')
    expect(getUi5TimePickerPattern('short')).toBe('HH:mm')
    expect(getUi5TimePickerPattern('medium', 'en-US')).toBe('h:mm:ss a')
    expect(getUi5TimePickerPattern('short', 'de_DE')).toBe('HH:mm')
    expect(getUi5TimePickerPattern('short', 'ko-KR')).toBe('a h:mm')
  })

  it('returns abbreviated locale day periods', () => {
    expect(getUi5TimePickerDayPeriod('en-US', 'am')).toBe('AM')
    expect(getUi5TimePickerDayPeriod('en-US', 'pm')).toBe('PM')
    expect(getUi5TimePickerDayPeriod('es-ES', 'am')).toBe('a. m.')
  })

  it('builds the TimeSemanticMaskHelper mask and rules', () => {
    expect(createUi5TimePickerMask('HH:mm:ss')).toEqual({
      mask: 'h9:59:59',
      rules: [{ maskFormatSymbol: 'h', regex: '[0012]' }, { maskFormatSymbol: '5', regex: '[0-5]' }],
    })
    expect(createUi5TimePickerMask('h:mm a', 'en-US')).toEqual({
      mask: 'h9:59 AB',
      rules: [
        { maskFormatSymbol: 'h', regex: '[\\s1]' },
        { maskFormatSymbol: '5', regex: '[0-5]' },
        { maskFormatSymbol: 'A', regex: '[AP]' },
        { maskFormatSymbol: 'B', regex: '[M]' },
      ],
    })
    expect(createUi5TimePickerMask('HH \'h\' mm').mask).toBe('h9 ^h 59')
  })

  it('returns independent rule objects per call', () => {
    const first = createUi5TimePickerMask('HH:mm')
    first.rules[0]!.regex = 'mutated'
    expect(createUi5TimePickerMask('HH:mm').rules[0]!.regex).toBe('[0012]')
  })

  it('adds the MaskInput default digit rule only when missing', () => {
    expect(withUi5TimePickerDigitRule([]).map(rule => rule.maskFormatSymbol)).toEqual(['9'])
    const custom = { maskFormatSymbol: '9', regex: '[0-4]' }
    expect(withUi5TimePickerDigitRule([custom])).toEqual([custom])
  })

  it('applies replaceChar completions for hours and minutes', () => {
    expect(normalize('1234', 'HH:mm')).toBe('12:34')
    expect(normalize('415', 'HH:mm')).toBe('04:15')
    expect(normalize('226', 'HH:mm')).toBe('22:06')
    expect(normalize('2415', 'HH:mm')).toBe('21:5-')
    expect(normalize('2400', 'HH:mm', undefined, true)).toBe('24:00')
    expect(normalize('', 'HH:mm')).toBe('')
  })

  it('pads non-leading-zero hours with the UI5 leading space', () => {
    expect(normalize('930a', 'h:mm a', 'en-US')).toBe(' 9:30 AM')
  })

  it('completes day periods case-insensitively, including Unicode spacing', () => {
    expect(normalize('1230p', 'hh:mm a', 'en-US')).toBe('12:30 PM')
    expect(normalize('1230a. ', 'hh:mm a', 'es-ES')).toBe('12:30 a. m.')
  })

  it('writes the masked text into a focused field and moves the caret to the next empty slot', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()
    await nextTick()
    input.value = '4'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(input.value).toBe('04:--')
    expect(input.selectionStart).toBe(3)
    input.value = '04:15'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(input.value).toBe('04:15')
    wrapper.unmount()
  })

  it('commits the typed value on Enter without leaving the field, once', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const input = wrapper.get('input')
    await input.trigger('focus')
    await input.setValue('1745')
    await input.trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(wrapper.emitted('change')?.[0]?.slice(0, 2)).toEqual(['17:45', true]))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['17:45'])
    await input.trigger('blur')
    await nextTick()
    expect(wrapper.emitted('change')).toHaveLength(1)
    wrapper.unmount()
  })
})
