import type { Ui5TimePickerEventHandler, Ui5TimePickerPublicApi } from '../../packages/ui5-vue/src/ui5TimePicker'
import { runInNewContext } from 'node:vm'
import { ui5DateFormatLocaleData } from '@ui5-vue/core/ui5DateFormatLocaleData'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { createODataV4Model, createODataV4PropertyType, ODataContext } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { ui5DateTimeFieldMetadata } from '../../packages/ui5-vue/src/ui5DateTimeFieldMetadata'
import Ui5InputBase from '../../packages/ui5-vue/src/Ui5InputBase.vue'
import Ui5TimePicker from '../../packages/ui5-vue/src/Ui5TimePicker.vue'
import Ui5TimePickerClocks from '../../packages/ui5-vue/src/Ui5TimePickerClocks.vue'
import { ui5TimePickerMetadata } from '../../packages/ui5-vue/src/ui5TimePickerMetadata'
import Ui5TimePickerSliders from '../../packages/ui5-vue/src/Ui5TimePickerSliders.vue'

describe('time picker', () => {
  it('shows and clears target OData messages for a bound value', async () => {
    const fetcher = vi.fn(async () => new Response(null, {
      status: 204,
      headers: { 'sap-messages': JSON.stringify([{ code: 'TIME_WARNING', message: 'Check this time', target: 'Time', numericSeverity: 3 }]) },
    }))
    const model = createODataV4Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', updateGroupId: '$direct', fetch: fetcher })
    const context = new ODataContext('/Events(1)', { ID: 1, Time: '09:30:00' })
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ times: model }).setBindingContext(context, 'times')
        return () => h(Ui5TimePicker, { displayFormat: 'HH:mm', value: '09:30:00', valueState: 'None' })
      },
    })
    const wrapper = mount(Fixture)
    const api = wrapper.getComponent(Ui5TimePicker).vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { path: 'Time', model: 'times', type: createODataV4PropertyType('Edm.String') })
    await nextTick()
    await api.getBinding('value')?.setValue?.('10:00')
    await nextTick()

    expect(api.getValueState()).toBe('Warning')
    expect(api.getValueStateText()).toBe('Check this time')
    model.clearMessages('/Events(1)/Time')
    await nextTick()
    expect(api.getValueState()).toBe('None')
    expect(api.getValueStateText()).toBe('')
    wrapper.unmount()
  })

  it.each(Object.keys(ui5DateFormatLocaleData).flatMap(localeId => (['short', 'medium'] as const).map(style => [localeId, style] as const)))(
    'round-trips pinned OpenUI5 CLDR %s %s time formats',
    (localeId, style) => {
      const wrapper = mount(Ui5TimePicker, { props: { displayFormat: style, valueFormat: style, localeId } })
      const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
      api.setDateValue(new Date(2000, 0, 1, 13, 45, 30))
      const formattedValue = api.getValue()
      api.setValue('')
      api.setValue(formattedValue)
      expect(api.getDateValue()?.getHours()).toBe(13)
      expect(api.getDateValue()?.getMinutes()).toBe(45)
      expect(api.getDateValue()?.getSeconds()).toBe(style === 'short' ? 0 : 30)
      wrapper.unmount()
    },
  )

  it('accepts SAP underscore locale identifiers in the TimePickerSliders formatter', () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { localeId: 'ar_EG', displayFormat: 'h:mm a', valueFormat: 'h:mm a', value: '٩:٣٠ م' },
    })
    expect(wrapper.findAll('.sapMTPColumn')).toHaveLength(3)
    expect(wrapper.text()).toContain('م')
    wrapper.unmount()
  })

  it('hides the value help icon when read-only but keeps it when disabled', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', editable: false } })
    expect(wrapper.find('.sapMInputBaseIconEvents').exists()).toBe(false)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.get('.sapMTimePicker').classes()).not.toContain('sapMInputBaseHasEndIcons')
    api.setEditable(true)
    api.setEnabled(false)
    await nextTick()
    expect(wrapper.find('.sapMInputBaseIconEvents').exists()).toBe(true)
    expect(wrapper.get('.sapMTimePicker').classes()).toContain('sapMInputBaseHasEndIcons')
    wrapper.unmount()
  })

  it('forwards consumer classes and styles to the input root', () => {
    const wrapper = mount(Ui5TimePicker, {
      attrs: {
        class: 'tw-w-[20rem] custom-time-picker',
        style: { marginTop: '2px' },
      },
    })
    const root = wrapper.get('.sapMTimePicker')

    expect(root.classes()).toContain('tw-w-[20rem]')
    expect(root.classes()).toContain('custom-time-picker')
    expect((root.element as HTMLElement).style.marginTop).toBe('2px')
    wrapper.unmount()
  })

  it('keeps the DateTimeField focus class in desktop high-zoom mode', async () => {
    vi.stubGlobal('visualViewport', {
      width: 280,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30' } })
    const input = wrapper.get('input')

    expect(wrapper.get('.sapMTimePicker').classes()).toContain('sapMTimePickerHighZoom')
    await input.trigger('focus')
    expect(wrapper.get('.sapMTimePicker').classes()).toContain('sapMFocus')
    wrapper.unmount()
  })

  it('shows the empty mask on focus and clears it without committing on blur', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const input = wrapper.get('input')

    expect(input.element.value).toBe('')
    await input.trigger('focus')
    await nextTick()
    expect(input.element.value).toBe('--:--')
    expect(input.attributes('aria-description')).toBe('e.g. 23:59')
    expect(wrapper.emitted('liveChange')).toBeUndefined()

    await input.trigger('blur')
    await nextTick()
    expect(input.element.value).toBe('')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('selects a completed masked value on focus', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30', displayFormat: 'HH:mm', localeId: 'de-DE', width: '20rem' } })
    const input = wrapper.get('input').element as HTMLInputElement

    input.focus()
    await vi.waitFor(() => {
      expect(input.selectionStart).toBe(0)
      expect(input.selectionEnd).toBe(input.value.length)
    })
    wrapper.unmount()
  })

  it('supports the SAP value prop alias and keeps Vue modelValue precedence', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { value: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(api.getValue()).toBe('09:30')
    expect(wrapper.get('input').element.value).toBe('09:30')

    await wrapper.setProps({ value: '10:15' })
    expect(api.getValue()).toBe('10:15')
    expect(wrapper.get('input').element.value).toBe('10:15')

    await wrapper.setProps({ modelValue: '11:45' })
    expect(api.getValue()).toBe('11:45')
    await wrapper.setProps({ value: '12:00' })
    expect(api.getValue()).toBe('11:45')
    wrapper.unmount()
  })

  it('returns the TimePicker default width when no width is set', async () => {
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getWidth()).toBe('100%')
    api.setWidth('20rem')
    await nextTick()
    expect(api.getWidth()).toBe('20rem')
    wrapper.unmount()
  })

  it('does not open the value-state message while the picker popup is open', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm', valueState: 'Error' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const inputBaseApi = wrapper.findComponent(Ui5InputBase).vm as unknown as {
      closeValueStateMessage: () => void
      shouldValueStateMessageBeOpened: () => boolean
    }
    const input = wrapper.get('input')

    await input.trigger('focus')
    await nextTick()
    expect(document.querySelector('.sapMValueStateMessage')).not.toBeNull()
    inputBaseApi.closeValueStateMessage()
    await nextTick()
    expect(document.querySelector('.sapMValueStateMessage')).toBeNull()
    await input.trigger('blur')
    await nextTick()
    await api.open()
    expect(document.querySelector('.ui5-vue-timepicker-popup')).not.toBeNull()
    expect(inputBaseApi.shouldValueStateMessageBeOpened()).toBe(false)
    await input.trigger('focus')
    await nextTick()
    expect(document.querySelector('.ui5-vue-timepicker-popup')).toBeNull()
    api.close()
    expect(inputBaseApi.shouldValueStateMessageBeOpened()).toBe(true)
    wrapper.unmount()
  })

  it('uses the inherited DateTimeField value-state default and custom picker header text', async () => {
    const defaultText = mount(Ui5TimePicker, { props: { modelValue: '09:30', valueState: 'Error' } })
    const defaultApi = defaultText.vm as unknown as Ui5TimePickerPublicApi

    await defaultApi.open()
    expect(document.querySelector('.ui5-vue-timepicker-popup .sapMValueStateHeaderText')?.textContent).toBe('Invalid entry')
    defaultApi.close()
    defaultText.unmount()

    const customText = mount(Ui5TimePicker, { props: { modelValue: '09:30', valueState: 'Warning', valueStateText: 'Check the selected time' } })
    const customApi = customText.vm as unknown as Ui5TimePickerPublicApi

    await customApi.open()
    expect(document.querySelector('.ui5-vue-timepicker-popup .sapMValueStateHeaderText')?.textContent).toBe('Check the selected time')
    customApi.close()
    customText.unmount()
  })

  it('refreshes the generated placeholder when the inherited display format changes', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { localeId: 'en-US', displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    expect(input.attributes('placeholder')).toBe('e.g. 23:59')
    api.setDisplayFormat('hh:mm a')
    await nextTick()
    expect(input.attributes('placeholder')).toBe('e.g. 11:59 PM')
    wrapper.unmount()
  })

  it('does not commit the draft when focus moves to a value-state message link', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', valueState: 'Error' },
      slots: { formattedValueStateText: () => h('a', { href: '#help' }, 'Help') },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    await input.trigger('focus')
    await nextTick()
    const link = document.querySelector<HTMLAnchorElement>('.sapMValueStateMessage a')
    expect(link).not.toBeNull()
    await input.setValue('10:20')
    input.element.dispatchEvent(new FocusEvent('blur', { relatedTarget: link }))
    input.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: link }))
    await nextTick()

    expect(api.getValue()).toBe('09:30')
    expect(input.element.value).toBe('10:20')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('exposes chainable step and 24-hour APIs and updates current-time picker state', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(api.getMinutesStep()).toBe(1)
    expect(api.getSecondsStep()).toBe(1)
    expect(api.getSupport2400()).toBe(false)
    expect(api.getShowCurrentTimeButton()).toBe(false)

    api.setMinutesStep(0).setSecondsStep(15).setSupport2400(true).setShowCurrentTimeButton(true)
    expect(api.getMinutesStep()).toBe(1)
    expect(api.getSecondsStep()).toBe(15)
    expect(api.getSupport2400()).toBe(true)
    expect(wrapper.emitted('update:minutesStep')).toEqual([[1]])
    expect(wrapper.emitted('update:secondsStep')).toEqual([[15]])
    expect(wrapper.emitted('update:support2400')).toEqual([[true]])
    api.setValue('24:00')
    await nextTick()
    expect(api.getDateValue()?.getHours()).toBe(0)
    expect(wrapper.get('input').element.value).toBe('24:00')

    await api.open()
    await nextTick()
    expect(document.body.querySelector('.sapMTPNow')?.getAttribute('aria-label')).toBe('Now')
    expect(document.body.querySelector('.sapMTPNow .sapMBtnIcon')?.getAttribute('data-sap-ui-icon-content')).toBe('\uE012')
    expect(wrapper.emitted('update:showCurrentTimeButton')).toEqual([[true]])
    wrapper.unmount()
  })

  it('rejects non-integer step settings like the SAP int properties', async () => {
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(() => api.setMinutesStep(1.5)).toThrow(/expected int for property "minutesStep"/)
    expect(() => api.setSecondsStep(2.5)).toThrow(/expected int for property "secondsStep"/)
    expect(api.getMinutesStep()).toBe(1)
    expect(api.getSecondsStep()).toBe(1)
    expect(() => mount(Ui5TimePicker, { props: { minutesStep: 1.5 } })).toThrow(/expected int for property "minutesStep"/)
    wrapper.unmount()

    const errors: unknown[] = []
    const controlled = mount(Ui5TimePicker, { global: { config: { errorHandler: error => errors.push(error) } } })
    const controlledApi = controlled.vm as unknown as Ui5TimePickerPublicApi
    await controlled.setProps({ secondsStep: 2.5 })
    expect(errors).toHaveLength(1)
    expect(controlledApi.getSecondsStep()).toBe(1)
    controlled.unmount()
  })

  it('rejects non-boolean TimePicker property values', () => {
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(() => api.setEnabled('false' as unknown as boolean)).toThrow(/expected boolean for property "enabled"/)
    expect(() => api.setEditable(0 as unknown as boolean)).toThrow(/expected boolean for property "editable"/)
    expect(() => api.setSupport2400('true' as unknown as boolean)).toThrow(/expected boolean for property "support2400"/)
    expect(() => api.setShowCurrentTimeButton(1 as unknown as boolean)).toThrow(/expected boolean for property "showCurrentTimeButton"/)
    expect(api.getEnabled()).toBe(true)
    expect(api.getEditable()).toBe(true)
    expect(api.getSupport2400()).toBe(false)
    expect(api.getShowCurrentTimeButton()).toBe(false)
    wrapper.unmount()
  })

  it('coerces DateTimeField string setter values like ManagedObject', () => {
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setLocaleId(123 as unknown as string)
    api.setDisplayFormat(24 as unknown as string)
    api.setValueFormat(12 as unknown as string)
    api.setMask(99 as unknown as string)

    expect(api.getLocaleId()).toBe('123')
    expect(api.getDisplayFormat()).toBe('24')
    expect(api.getValueFormat()).toBe('12')
    expect(api.getMask()).toBe('99')
    expect(wrapper.emitted('update:localeId')).toEqual([['123']])
    expect(wrapper.emitted('update:displayFormat')).toEqual([['24']])
    expect(wrapper.emitted('update:valueFormat')).toEqual([['12']])
    wrapper.unmount()
  })

  it('exposes mask configuration and rule aggregation APIs', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(api.getMask()).toBe('h9:59')
    expect(api.getMaskMode()).toBe('On')
    expect(api.getPlaceholderSymbol()).toBe('-')
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    api.setPlaceholderSymbol('##')
    api.setPlaceholderSymbol('')
    expect(api.getPlaceholderSymbol()).toBe('-')
    expect(error).toHaveBeenCalledTimes(2)
    expect(error).toHaveBeenCalledWith('Invalid placeholder symbol string given')
    api.setPlaceholderSymbol('5')
    expect(api.getPlaceholderSymbol()).toBe('-')
    expect(error).toHaveBeenCalledWith('Rejecting placeholder symbol because it is included as a regex in an existing mask input rule.')
    error.mockRestore()
    api.setPlaceholderSymbol('#')
    expect(api.getPlaceholderSymbol()).toBe('#')
    api.setValue('09:30')
    expect(api.getPlaceholderSymbol()).toBe('-')
    const generatedRules = api.getRules()
    expect(generatedRules.map(rule => rule.maskFormatSymbol)).toEqual(['h', '5'])

    const destroyRule = vi.fn()
    const letterRule = { maskFormatSymbol: 'x', regex: '[A-Z]', destroy: destroyRule }
    const digitsRule = { maskFormatSymbol: '9', regex: '[0-9]' }
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    api.addRule({ maskFormatSymbol: 'xx', regex: '[A-Z]' })
    api.addRule({ maskFormatSymbol: 'x', regex: '' })
    expect(api.getRules()).toEqual(generatedRules)
    expect(errors.mock.calls).toEqual([
      ['The mask format symbol \'xx\' is not valid'],
      ['The regex value \'\' is not valid'],
    ])
    errors.mockRestore()
    api.setMask('99:99').addRule(letterRule).insertRule(digitsRule, 0)
    expect(api.getRules()).toEqual([...generatedRules, digitsRule, letterRule])
    api.insertRule(letterRule, -2)
    expect(api.getRules()).toEqual([...generatedRules, letterRule, digitsRule])
    api.insertRule(letterRule, 20)
    expect(api.getRules()).toEqual([...generatedRules, digitsRule, letterRule])
    expect(api.getMask()).toBe('99:99')
    const maskWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    api.setMask(null)
    expect(api.getMask()).toBe('99:99')
    expect(maskWarning).toHaveBeenCalledWith('Setting an empty mask is pointless. Make sure you set it with a non-empty value.')
    maskWarning.mockRestore()
    expect(api.indexOfRule(digitsRule)).toBe(2)
    expect(api.getRules()).toEqual([...generatedRules, digitsRule, letterRule])
    await wrapper.get('input').setValue('1234')
    expect(wrapper.get('input').element.value).toBe('12:34')
    expect(api.removeRule(letterRule)).toBe(letterRule)
    expect(api.removeAllRules().map(rule => rule.maskFormatSymbol)).toEqual(['h', '5', '9'])
    expect(api.getRules()).toEqual([])
    api.addRule(letterRule)
    expect(api.destroyRules().getRules()).toEqual([])
    expect(destroyRule).toHaveBeenCalledOnce()
    expect(wrapper.emitted('update:rules')?.length).toBeGreaterThanOrEqual(4)
    expect(() => api.setMaskMode('invalid' as 'On')).toThrow(TypeError)
    wrapper.unmount()
  })

  it('builds and refreshes the semantic input mask from displayFormat', () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', localeId: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getMask()).toBe('h9:59')
    expect(api.getPlaceholderSymbol()).toBe('-')
    api.setPlaceholderSymbol('#')
    api.setDisplayFormat('hh:mm a')
    expect(api.getPlaceholderSymbol()).toBe('-')
    expect(api.getMask()).toBe('h9:59 AB')
    expect(api.getRules().map(rule => rule.maskFormatSymbol)).toEqual(['h', '5', 'A', 'B'])
    wrapper.unmount()
  })

  it('applies the generated semantic mask during desktop input', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm', modelValue: '' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    await wrapper.get('input').setValue('1234')

    expect(api.getMask()).toBe('h9:59')
    expect(wrapper.get('input').element.value).toBe('12:34')

    await wrapper.get('input').setValue('415')
    expect(wrapper.get('input').element.value).toBe('04:15')

    await wrapper.get('input').setValue('226')
    expect(wrapper.get('input').element.value).toBe('22:06')

    await wrapper.get('input').setValue('2415')
    expect(wrapper.get('input').element.value).toBe('21:5-')

    await wrapper.get('input').setValue('24')
    expect(wrapper.get('input').element.value).toBe('2-:--')

    api.setSupport2400(true)
    await wrapper.get('input').setValue('2400')
    expect(wrapper.get('input').element.value).toBe('24:00')
    wrapper.unmount()
  })

  it('completes a case-insensitive day-period prefix in the generated mask', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'hh:mm a', valueFormat: 'hh:mm a', localeId: 'en-US', maskMode: 'Enforce', modelValue: '' },
    })
    await wrapper.get('input').setValue('1230p')
    expect(wrapper.get('input').element.value).toBe('12:30 PM')

    await wrapper.get('input').setValue('1230a')
    expect(wrapper.get('input').element.value).toBe('12:30 AM')
    wrapper.unmount()
  })

  it('completes localized day-period prefixes that include Unicode spacing', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'hh:mm a', valueFormat: 'hh:mm a', localeId: 'es-ES', maskMode: 'Enforce', modelValue: '' },
    })

    await wrapper.get('input').setValue('1230a.\u202F')

    expect(wrapper.get('input').element.value).toBe('12:30 a.\u202Fm.')
    wrapper.unmount()
  })

  it('exposes the DateTimeField TimePicker accessibility contract', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', localeId: 'de-DE', required: true } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    expect(wrapper.getComponent(Ui5InputBase).props('autocomplete')).toBe('off')
    expect(input.attributes('aria-roledescription')).toBe('Zeiteingabe')
    expect(wrapper.get('.sapMInputBaseIcon.sapUiIcon').attributes('data-sap-ui-icon-content')).toBe('\uE0A4')
    expect(input.attributes('aria-haspopup')).toBe('dialog')
    expect(input.attributes('aria-autocomplete')).toBe('none')
    expect(input.attributes('autocomplete')).toBe('off')
    expect(input.attributes('maxlength')).toBe('512')
    expect(api.getAccessibilityInfo()).toMatchObject({
      role: '',
      type: 'Zeiteingabe',
      description: `${input.attributes('placeholder')} Erforderlich`,
      autocomplete: 'none',
      haspopup: true,
      focusable: true,
      enabled: true,
      editable: true,
    })

    api.setValue('09:30')
    expect(api.getAccessibilityInfo().description).toBe('09:30 Erforderlich')
    api.setShowValueStateMessage(false)
    await nextTick()
    expect(wrapper.get('input').attributes('autocomplete')).toBeUndefined()
    wrapper.unmount()
  })

  it('uses the bound DateTimeField formatter in its accessibility description and display', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      formatValue: (value: unknown) => {
        const date = value as Date
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      },
      parseValue: (value: unknown) => {
        const [hour, minute] = String(value).split(':').map(Number)
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
      oOutputFormat: { format: () => 'bound formatted time' },
    }
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { type, value: '09:30' })
    api.setDateValue(new Date(1970, 0, 1, 9, 30))

    expect(api.getFormFormattedValue()).toBe('bound formatted time')
    expect(api.getAccessibilityInfo().description).toBe('bound formatted time')
    api.setDisplayFormat('HH:mm:ss')
    expect(wrapper.get('input').element.value).toBe('bound formatted time')
    await wrapper.setProps({ displayFormat: 'short' })
    expect(wrapper.get('input').element.value).toBe('bound formatted time')
    wrapper.unmount()
  })

  it('preserves 24:00 when displayFormat changes', async () => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '24:00', displayFormat: 'HH:mm', valueFormat: 'HH:mm', support2400: true },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(wrapper.get('input').element.value).toBe('24:00')
    await wrapper.setProps({ displayFormat: 'HH:mm:ss' })
    expect(wrapper.get('input').element.value).toBe('24:00:00')
    await wrapper.setProps({ displayFormat: 'HH:mm' })
    expect(wrapper.get('input').element.value).toBe('24:00')
    api.setDisplayFormat('HH:mm:ss')
    expect(wrapper.get('input').element.value).toBe('24:00:00')
    expect(api.getValue()).toBe('24:00')
    wrapper.unmount()
  })

  it('preserves the 24:00 model value when setting a midnight dateValue after an hour adjustment', () => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '24:00', displayFormat: 'HH:mm', valueFormat: 'HH:mm', support2400: true },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setDateValue(new Date(1970, 0, 1, 1, 0))
    expect(api.getValue()).toBe('01:00')
    api.setDateValue(new Date(1970, 0, 1, 0, 0))
    expect(api.getValue()).toBe('24:00')
    expect(wrapper.get('input').element.value).toBe('24:00')
    wrapper.unmount()
  })

  it('forwards inherited InputBase state and reacts to inherited state API updates', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'HH:mm', name: 'meeting-time', required: true, valueState: 'Error', valueStateText: 'Invalid time' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    expect(input.attributes('name')).toBe('meeting-time')
    expect(input.attributes('aria-required')).toBe('true')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')

    api.setValueState('Warning')
    await nextTick()
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperWarning')
    wrapper.unmount()
  })

  it('disables the input mask on mobile phones and tablets', async () => {
    for (const device of [
      { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l', maxTouchPoints: 5 },
      { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 },
    ]) {
      vi.stubGlobal('navigator', { ...device, language: 'en-US' })
      const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', mask: '99:99', modelValue: '' } })
      expect(wrapper.get('input').attributes('readonly')).toBeDefined()
      await wrapper.get('input').setValue('1234')
      expect(wrapper.get('input').element.value).toBe('1234')
      wrapper.unmount()
    }
  })

  it('uses SAP keyboard shortcuts to open and close the picker', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(api.isOpen()).toBe(false)
    await input.trigger('keydown', { key: 'F4' })
    expect(api.isOpen()).toBe(true)
    await input.trigger('keydown', { key: 'F4' })
    expect(api.isOpen()).toBe(false)
    await input.trigger('keydown', { key: 'ArrowUp', altKey: true })
    expect(api.isOpen()).toBe(true)
    await input.trigger('keydown', { key: 'Escape' })
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('opens the picker with Enter and Space on mobile', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      language: 'en-US',
    })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    await input.trigger('keydown', { key: 'Enter' })
    expect(api.isOpen()).toBe(true)
    await input.trigger('keydown', { key: 'Escape' })
    await input.trigger('keydown', { key: ' ' })
    expect(api.isOpen()).toBe(true)
    wrapper.unmount()
  })

  it('opens the numeric picker on phone focus without opening the value-state message', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      language: 'en-US',
    })
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', valueState: 'Error' },
    })

    await wrapper.get('input').trigger('focus')
    await nextTick()
    expect(document.querySelector('.ui5-vue-timepicker-numeric-popup')).not.toBeNull()
    expect(document.querySelector('.sapMValueStateMessage')).toBeNull()
    wrapper.unmount()
  })

  it('renders the full-screen phone clock dialog and toggles to manual time entry', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      language: 'en-US',
    })
    vi.stubGlobal('visualViewport', { width: 390, height: 844, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    await wrapper.get('.sapMInputBaseIconEvents').trigger('click')
    await nextTick()
    const phoneDialog = document.querySelector('.ui5-vue-timepicker-phone-dialog')
    expect(phoneDialog?.getAttribute('aria-modal')).toBe('true')
    expect(phoneDialog?.getAttribute('style')).toContain('width: 100vw')
    expect(phoneDialog?.querySelector('.sapMTPClocksContainer')).not.toBeNull()

    await document.querySelector<HTMLButtonElement>('[aria-label="Switch to keyboard input"]')?.click()
    await nextTick()
    expect(phoneDialog?.querySelector('.sapMTPInputsContainer')).not.toBeNull()
    expect(phoneDialog?.querySelectorAll('.sapMTPInputsContainer input')).toHaveLength(2)
    expect(phoneDialog?.querySelector('[aria-label="Switch to clock input"]')).not.toBeNull()
    const hourInput = phoneDialog?.querySelector<HTMLInputElement>('.sapMTPInputsContainer input')
    expect(hourInput).not.toBeNull()
    hourInput!.value = '10'
    hourInput!.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    await document.querySelector<HTMLButtonElement>('[aria-label="Switch to clock input"]')?.click()
    await nextTick()
    expect(phoneDialog?.querySelector('.sapMTPClocksContainer')).not.toBeNull()
    expect(phoneDialog?.querySelector('.sapMTPCButtons .sapMToggleBtnPressed .sapMBtnContent')?.textContent).toBe('10')
    await phoneDialog?.querySelector<HTMLButtonElement>('.sapMPopoverFooter button')?.click()
    await nextTick()
    expect(api.getValue()).toBe('10:30')
    api.close()
    wrapper.unmount()

    vi.stubGlobal('visualViewport', { width: 320, height: 700, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    const highZoomWrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    await highZoomWrapper.get('input').trigger('click')
    await nextTick()
    const highZoomDialog = document.querySelector('.ui5-vue-timepicker-phone-dialog')
    expect(highZoomDialog?.getAttribute('aria-modal')).toBe('true')
    expect(highZoomDialog?.getAttribute('style')).toContain('width: 100vw')
    expect(highZoomDialog?.classList.contains('ui5-vue-timepicker-phone-dialog')).toBe(true)
    expect(highZoomDialog?.querySelector('.sapMPopoverHeader')).toBeNull()
    expect(highZoomDialog?.querySelectorAll('.sapMTPInputsContainer input')).toHaveLength(2)
    highZoomWrapper.unmount()
  })

  it('uses the clock picker on mobile tablets instead of the phone numeric picker', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-X900) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      language: 'en-US',
    })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    await input.trigger('focus')
    await nextTick()
    expect(document.querySelector('.ui5-vue-timepicker-popup')).not.toBeNull()
    expect(document.querySelector('.ui5-vue-timepicker-numeric-popup')).toBeNull()
    expect(document.querySelector('.sapMTPClock')).not.toBeNull()
    api.close()
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(document.querySelector('.ui5-vue-timepicker-numeric-popup')).toBeNull()
    expect(document.querySelector('.sapMTPClock')).not.toBeNull()
    wrapper.unmount()
  })

  it('adjusts the selected time with PageUp and PageDown modifiers', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30:00', displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    await input.trigger('keydown', { key: 'PageUp' })
    expect(api.getValue()).toBe('10:30:00')
    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['10:30:00', true])

    await input.trigger('keydown', { key: 'PageUp', shiftKey: true })
    expect(api.getValue()).toBe('10:31:00')
    await input.trigger('keydown', { key: 'PageDown', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('10:30:59')
    expect(api.getDateValue()?.getSeconds()).toBe(59)
    await input.trigger('keydown', { key: 'PageUp', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('10:31:00')
    await input.trigger('keydown', { key: 'PageDown' })
    expect(api.getValue()).toBe('09:31:00')

    const beforeIgnoredModifiers = api.getValue()
    const pageDownWithAlt = new KeyboardEvent('keydown', { key: 'PageDown', altKey: true, bubbles: true, cancelable: true })
    input.element.dispatchEvent(pageDownWithAlt)
    expect(api.getValue()).toBe(beforeIgnoredModifiers)
    expect(pageDownWithAlt.defaultPrevented).toBe(false)
    const pageUpWithExtraModifier = new KeyboardEvent('keydown', { key: 'PageUp', shiftKey: true, altKey: true, bubbles: true, cancelable: true })
    input.element.dispatchEvent(pageUpWithExtraModifier)
    expect(api.getValue()).toBe(beforeIgnoredModifiers)
    expect(pageUpWithExtraModifier.defaultPrevented).toBe(false)

    api.setEditable(false)
    await input.trigger('keydown', { key: 'PageUp' })
    expect(api.getValue()).toBe('09:31:00')
    expect(wrapper.emitted('update:dateValue')?.at(-1)?.[0]).toBe(api.getDateValue())
    wrapper.unmount()
  })

  it.each([
    ['hour', { key: 'PageDown' }, '01:00:00'],
    ['minute', { key: 'PageDown', shiftKey: true }, '01:59:00'],
    ['second', { key: 'PageDown', shiftKey: true, ctrlKey: true }, '01:59:59'],
  ] as const)('corrects a backwards %s adjustment across the daylight-saving gap', async (_unit, keyEvent, expectedValue) => {
    const gapStart = new Date(2026, 2, 29, 2, 0, 0)
    if (gapStart.getHours() !== 3)
      return

    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.setDateValue(new Date(2026, 2, 29, 3, 0, 0))
    await wrapper.get('input').trigger('keydown', keyEvent)

    expect(api.getValue()).toBe(expectedValue)
    expect(api.getDateValue()?.getHours()).toBe(1)
    wrapper.unmount()
  })

  it('follows local clock movement across the daylight-saving repeated hour', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')
    const beforeRepeatedHour = new Date(2026, 9, 25, 2, 59, 59)
    if (beforeRepeatedHour.getTimezoneOffset() !== -120) {
      wrapper.unmount()
      return
    }

    api.setDateValue(beforeRepeatedHour)
    await input.trigger('keydown', { key: 'PageUp', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('03:00:00')
    expect(api.getDateValue()?.getTimezoneOffset()).toBe(-60)

    api.setDateValue(new Date(Date.UTC(2026, 9, 25, 1, 0, 0)))
    await input.trigger('keydown', { key: 'PageDown', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('02:59:59')
    expect(api.getDateValue()?.getTimezoneOffset()).toBe(-120)
    wrapper.unmount()
  })

  it('preserves OpenUI5 local-time adjustment semantics across Lord Howe half-hour DST transitions', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const springAfterGap = new Date(2026, 9, 4, 2, 30, 0)
    if (springAfterGap.getHours() !== 2 || springAfterGap.getTimezoneOffset() !== -660) {
      wrapper.unmount()
      return
    }

    api.setDateValue(springAfterGap)
    await wrapper.get('input').trigger('keydown', { key: 'PageDown', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('01:59:59')

    const beforeAutumnRollback = new Date(2026, 3, 5, 1, 59, 59)
    if (beforeAutumnRollback.getTimezoneOffset() !== -660) {
      wrapper.unmount()
      return
    }
    api.setDateValue(beforeAutumnRollback)
    await wrapper.get('input').trigger('keydown', { key: 'PageUp', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('02:00:00')
    expect(api.getDateValue()?.getTimezoneOffset()).toBe(-630)
    wrapper.unmount()
  })

  it('preserves local-time adjustment semantics across New York DST transitions', async () => {
    const springForward = new Date(2026, 2, 8, 3, 0, 0)
    if (springForward.getTimezoneOffset() !== 240)
      return

    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')

    api.setDateValue(springForward)
    await input.trigger('keydown', { key: 'PageDown' })
    expect(api.getValue()).toBe('01:00:00')
    expect(api.getDateValue()?.getTimezoneOffset()).toBe(300)

    api.setDateValue(new Date(Date.UTC(2026, 10, 1, 5, 59, 59)))
    await input.trigger('keydown', { key: 'PageUp', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('02:00:00')
    expect(api.getDateValue()?.getTimezoneOffset()).toBe(300)

    api.setDateValue(new Date(Date.UTC(2026, 10, 1, 6, 0, 0)))
    await input.trigger('keydown', { key: 'PageDown', shiftKey: true, ctrlKey: true })
    expect(api.getValue()).toBe('01:59:59')
    expect(api.getDateValue()?.getTimezoneOffset()).toBe(240)
    wrapper.unmount()
  })

  it('supports hideInput and opens by an external accessible trigger', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      platform: 'Win32',
      maxTouchPoints: 0,
      language: 'en-US',
    })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { hideInput: true, modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(api.getHideInput()).toBe(true)
    expect(wrapper.get('.sapMTimePicker').classes()).toContain('sapMTimePickerHiddenInput')
    const trigger = document.createElement('button')
    Object.defineProperty(trigger, 'getBoundingClientRect', { value: () => ({ left: 40, right: 80, top: 20, bottom: 44, width: 40, height: 24, x: 40, y: 20, toJSON: () => ({}) }) })
    document.body.append(trigger)

    api.openBy(trigger)
    await nextTick()
    expect(api.isOpen()).toBe(true)
    expect(document.body.querySelector('.ui5-vue-timepicker-popup')?.getAttribute('style')).toContain('left: 40px')
    api.setHideInput(false)
    await nextTick()
    expect(wrapper.get('.sapMTimePicker').classes()).not.toContain('sapMTimePickerHiddenInput')
    api.close()
    trigger.remove()
    wrapper.unmount()
  })

  it('opens by an external trigger as a full-screen dialog on phones', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
      language: 'en-US',
    })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { hideInput: true, modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const trigger = document.createElement('button')
    document.body.append(trigger)

    api.openBy(trigger)
    await nextTick()

    const dialog = document.querySelector('.ui5-vue-timepicker-phone-dialog') as HTMLElement | null
    expect(api.isOpen()).toBe(true)
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(dialog?.getAttribute('style')).toContain('width: 100vw')
    expect(dialog?.style.left).toBe('0px')
    api.close()
    trigger.remove()
    wrapper.unmount()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.querySelectorAll('.ui5-vue-timepicker-popup').forEach(el => el.remove())
  })

  it('inherits DateTimeField and exposes the SAP metadata contract', () => {
    expect(ui5TimePickerMetadata.getParent()).toBe(ui5DateTimeFieldMetadata)
    expect(ui5TimePickerMetadata.getName()).toBe('sap.m.TimePicker')
    expect(ui5DateTimeFieldMetadata.isAbstract()).toBe(true)
    expect(ui5DateTimeFieldMetadata.getAllProperties()).toMatchObject({
      displayFormat: { type: 'string', defaultValue: null, group: 'Appearance' },
      valueFormat: { type: 'string', defaultValue: null, group: 'Data' },
      dateValue: { type: 'object', defaultValue: null, group: 'Data' },
      initialFocusedDateValue: { type: 'object', defaultValue: null, group: 'Data', since: '1.54' },
    })
    expect(ui5DateTimeFieldMetadata.getAllEvents().liveChange).toMatchObject({
      parameters: {
        value: { type: 'string' },
        previousValue: { type: 'string' },
      },
      since: '1.104',
    })
    expect(ui5TimePickerMetadata.getProperty('initialFocusedDateValue')).toMatchObject({ defaultValue: null, since: '1.54' })
    expect(ui5TimePickerMetadata.getProperty('minutesStep')).toMatchObject({ defaultValue: 1, since: '1.40' })
    expect(ui5TimePickerMetadata.getProperty('placeholderSymbol')).toMatchObject({ defaultValue: '_' })
    expect(ui5TimePickerMetadata.getProperty('showCurrentTimeButton')).toMatchObject({ defaultValue: false, since: '1.98' })
    expect(ui5TimePickerMetadata.getInterfaces()).toEqual(expect.arrayContaining([
      'sap.ui.core.IFormContent',
      'sap.ui.core.ISemanticFormContent',
      'sap.m.IToolbarInteractiveControl',
      'sap.ui.core.ILabelable',
    ]))

    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Record<string, unknown>
    const missingMethods = ui5TimePickerMetadata.getAllPublicMethods().filter(name => typeof api[name] !== 'function')
    expect(missingMethods).toEqual([])
    wrapper.unmount()
  })

  it('exposes DateTimeField display-format and form-value APIs', () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(api.getDisplayFormatType()).toBeNull()
    expect(api.getFormFormattedValue()).toBe('09:30')
    wrapper.unmount()

    const invalid = mount(Ui5TimePicker, { props: { modelValue: '25:90', displayFormat: 'HH:mm' } })
    expect((invalid.vm as unknown as Ui5TimePickerPublicApi).getFormFormattedValue()).toBe('')
    invalid.unmount()
  })

  it('exposes inherited Control and ManagedObject API methods', () => {
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getUIArea()).toBeNull()
    expect(api.hasListeners()).toBe(false)
    expect(api.isPropertyInitial('required')).toBe(true)
    api.setRequired(true)
    expect(api.isPropertyInitial('required')).toBe(false)
    api.resetProperty('required')
    expect(api.getRequired()).toBe(false)
    expect(api.isPropertyInitial('showCurrentTimeButton')).toBe(true)
    api.setShowCurrentTimeButton(true)
    expect(api.isPropertyInitial('showCurrentTimeButton')).toBe(false)
    api.resetProperty('showCurrentTimeButton')
    expect(api.getShowCurrentTimeButton()).toBe(false)
    api.updateBindings()
    api.refreshDataState()
    expect(api.getBindingPath('value')).toBeUndefined()
    wrapper.unmount()
  })

  it('preserves the TimePicker drag and drop defaults', () => {
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getDraggable()).toBe(false)
    expect(api.getDroppable()).toBe(true)
    wrapper.unmount()
  })

  it('reformats a valid time when the inherited displayFormat setter changes', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', localeId: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(api.getDisplayFormat()).toBe('HH:mm')
    api.setDisplayFormat('h:mm a')
    await nextTick()
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('9:30 AM')
    expect(wrapper.get('input').element.value).toBe('9:30 AM')
    expect(api.getDisplayFormat()).toBe('h:mm a')
    expect(api.getValue()).toBe('09:30')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('update:displayFormat')).toEqual([['h:mm a']])
    expect(api.getFormFormattedValue()).toBe('9:30 AM')
    wrapper.unmount()

    const customPlaceholder = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', placeholderSymbol: '*' } })
    const customPlaceholderApi = customPlaceholder.vm as unknown as Ui5TimePickerPublicApi
    customPlaceholderApi.setDisplayFormat('h:mm a')
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    await customPlaceholder.setProps({ displayFormat: 'HH:mm:ss' })
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    customPlaceholderApi.setPlaceholderSymbol('*')
    customPlaceholderApi.setSupport2400(true).setLocaleId('de-DE')
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    customPlaceholderApi.setPlaceholderSymbol('*')
    await customPlaceholder.setProps({ localeId: 'fr-FR' })
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    customPlaceholderApi.setPlaceholderSymbol('*')
    await customPlaceholder.setProps({ support2400: true, modelValue: '09:30' })
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    customPlaceholderApi.setPlaceholderSymbol('*')
    customPlaceholderApi.setValue('10:15')
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    customPlaceholderApi.setPlaceholderSymbol('*')
    customPlaceholderApi.setDateValue(new Date(1970, 0, 1, 11, 45))
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    expect(() => customPlaceholderApi.setDateValue({ getTime: () => 0 } as unknown as Date)).toThrow('must be a Date or null')
    expect(customPlaceholderApi.getPlaceholderSymbol()).toBe('-')
    customPlaceholder.unmount()

    const unset = mount(Ui5TimePicker, { props: { modelValue: '09:30', localeId: 'en-US' } })
    const unsetApi = unset.vm as unknown as Ui5TimePickerPublicApi
    expect(unsetApi.getDisplayFormat()).toBe('')
    expect(unsetApi.getValueFormat()).toBe('')
    expect(unsetApi.getTitle()).toBe('')
    unset.unmount()

    const defaults = mount(Ui5TimePicker)
    expect((defaults.vm as unknown as Ui5TimePickerPublicApi).getLocaleId()).toBe('')
    defaults.unmount()
  })

  it('clears the connected DOM value when displayFormat changes without a dateValue', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '25:90', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getDateValue()).toBeNull()
    expect(wrapper.get('input').element.value).toBe('25:90')
    api.setDisplayFormat('HH:mm:ss')
    await nextTick()

    expect(api.getValue()).toBe('25:90')
    expect(wrapper.get('input').element.value).toBe('')
    wrapper.unmount()
  })

  it('updates the Escape restore value when setValue replaces a focused draft', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('08:00')

    api.setValue('11:45')
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('11:45')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('11:45')
    await wrapper.get('input').trigger('keydown', { key: 'Escape' })
    expect(wrapper.get('input').element.value).toBe('11:45')
    wrapper.unmount()
  })

  it('restores the last displayed value and fires liveChange when Escape cancels a draft', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')
    await input.trigger('focus')
    await input.setValue('08:00')
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    input.element.dispatchEvent(event)
    await nextTick()

    expect(event.defaultPrevented).toBe(true)
    expect(input.element.value).toBe('09:30')
    expect(api.getValue()).toBe('09:30')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toEqual({ value: '09:30', previousValue: '08:00' })
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('clears invalid typed text on Escape using the valid value baseline', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input')
    await input.trigger('focus')
    await input.setValue('not a time')
    expect(input.element.value).toBe('not a time')

    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    input.element.dispatchEvent(event)
    await nextTick()

    expect(event.defaultPrevented).toBe(true)
    expect(input.element.value).toBe('09:30')
    expect(api.getValue()).toBe('09:30')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toEqual({ value: '09:30', previousValue: '' })
    wrapper.unmount()
  })

  it('leaves the current input untouched when setValue receives the current value', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('10:00')
    const modelEvents = wrapper.emitted('update:modelValue')?.length ?? 0
    const dateEvents = wrapper.emitted('update:dateValue')?.length ?? 0

    api.setValue('09:30')
    await nextTick()

    expect(wrapper.get('input').element.value).toBe('10:00')
    expect(wrapper.emitted('update:modelValue')?.length ?? 0).toBe(modelEvents)
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateEvents)
    wrapper.unmount()
  })

  it('reformats the display when the controlled displayFormat prop changes', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', localeId: 'en-US' } })
    await wrapper.setProps({ displayFormat: 'h:mm a' })
    expect(wrapper.get('input').element.value).toBe('9:30 AM')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('9:30 AM')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('uses localized sample placeholders for configured formats and preserves caller placeholders', async () => {
    // SAPUI5 1.153: the default (medium) time format has a sample placeholder as well.
    const defaultFormat = mount(Ui5TimePicker, { props: { localeId: 'en-US' } })
    expect(defaultFormat.get('input').attributes('placeholder')?.replace(/\s/g, ' ')).toBe('e.g. 11:59:58 PM')
    defaultFormat.unmount()

    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', localeId: 'de-DE' } })
    expect(wrapper.get('input').attributes('placeholder')).toBe('z.B. 23:59')
    await wrapper.setProps({ displayFormat: 'h:mm a', localeId: 'en-US' })
    expect(wrapper.get('input').attributes('placeholder')).toBe('z.B. 11:59 PM')
    await wrapper.setProps({ placeholder: 'Enter a time' })
    expect(wrapper.get('input').attributes('placeholder')).toBe('Enter a time')
    wrapper.unmount()
  })

  it('uses the TimePicker medium value style when dateValue is set without valueFormat', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', localeId: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.setDateValue(new Date(2020, 0, 1, 14, 5, 9))
    await nextTick()

    expect(api.getValue()).toBe('2:05:09 PM')
    expect(wrapper.get('input').element.value).toBe('14:05')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('2:05:09 PM')
    wrapper.unmount()
  })

  it('uses the locale medium time style when displayFormat is unset', () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '9:30:00 AM', localeId: 'en-US' } })

    expect(wrapper.get('input').element.value).toBe('9:30:00 AM')
    wrapper.unmount()
  })

  it('treats full as a literal pattern because TimePicker only supports short, medium, and long styles', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { dateValue: new Date(2020, 0, 1, 9, 30), displayFormat: 'HH:mm', valueFormat: 'full' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setDisplayFormat('full')
    await nextTick()

    expect(wrapper.get('input').element.value).toBe('full')
    expect(api.getValue()).toBe('full')
    wrapper.unmount()
  })

  it('coerces the title through the ManagedObject string property contract', () => {
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setTitle(123 as unknown as string)

    expect(api.getTitle()).toBe('123')
    expect(wrapper.emitted('update:title')?.at(-1)).toEqual(['123'])
    wrapper.unmount()
  })

  it('uses the TimeFormat locale fallback when the default value style does not match', () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', localeId: 'de-DE' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getDateValue()?.getMinutes()).toBe(30)
    expect(api.getFormFormattedValue()).toBe('09:30')
    expect(wrapper.get('input').element.value).toBe('09:30')
    wrapper.unmount()
  })

  it('coerces programmatic value arguments like ManagedObject string properties', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setValue(123 as unknown as string)
    await nextTick()
    expect(api.getValue()).toBe('123')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['123'])

    api.setValue(null as unknown as string)
    await nextTick()
    expect(api.getValue()).toBe('')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([''])
    wrapper.unmount()
  })

  it('disables support2400 when the display format has no uppercase H token', () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { displayFormat: 'h:mm a', valueFormat: 'HH:mm', support2400: true, maskMode: 'Off' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setValue('24:00')

    expect(api.getSupport2400()).toBe(true)
    expect(api.getDateValue()).toBeNull()
    wrapper.unmount()
  })

  it('uses a bound date type placeholder when available', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: '09:30', type: { formatValue: value => value, parseValue: value => value, validateValue() {}, getPlaceholderText: () => 'Bound time example' } })
    await nextTick()
    expect(wrapper.get('input').attributes('placeholder')).toBe('Bound time example')
    wrapper.unmount()
  })

  it.each(['21:30:15', '213015'])('uses the explicit TimeFormat fallback for %s', (value) => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: value, localeId: 'en-US', displayFormat: 'HH:mm', valueFormat: 'HH:mm' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getDateValue()?.getHours()).toBe(21)
    expect(api.getDateValue()?.getMinutes()).toBe(30)
    expect(api.getDateValue()?.getSeconds()).toBe(15)
    expect(wrapper.get('input').element.value).toBe('21:30')
    wrapper.unmount()
  })

  it('rejects partial values that do not match any DateFormat time fallback', () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '2130', localeId: 'en-US', displayFormat: 'HH:mm', valueFormat: 'HH:mm' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getDateValue()).toBeNull()
    expect(api.getFormFormattedValue()).toBe('')
    wrapper.unmount()
  })

  it('keeps the value format separate from the displayed time and synchronizes dateValue', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: {
        modelValue: '10-15-30',
        displayFormat: 'h:mm a',
        valueFormat: 'HH-mm-ss',
        localeId: 'en-US',
      },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.get('input').element.value).toBe('10:15 AM')
    expect(api.getValue()).toBe('10-15-30')
    expect(api.getValueFormat()).toBe('HH-mm-ss')
    expect(api.getDateValue()).toMatchObject({ getHours: expect.any(Function) })
    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getDateValue()?.getMinutes()).toBe(15)
    expect(api.getDateValue()?.getSeconds()).toBe(30)

    api.setDateValue(new Date(2020, 4, 6, 14, 5, 9))
    await nextTick()
    expect(api.getValue()).toBe('14-05-09')
    expect(wrapper.get('input').element.value).toBe('2:05 PM')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('14-05-09')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['14-05-09'])
    expect(wrapper.emitted('update:dateValue')?.at(-1)?.[0]).toMatchObject({
      getHours: expect.any(Function),
    })
    wrapper.unmount()
  })

  it('does not refresh InputBase lastValue when setDateValue leaves model value unchanged', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: {
        modelValue: '10-15',
        displayFormat: 'h:mm:ss a',
        valueFormat: 'HH-mm',
        localeId: 'en-US',
      },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const inputBase = wrapper.getComponent(Ui5InputBase)
    const previousLastValue = inputBase.vm.getLastValue()
    const modelValueEvents = wrapper.emitted('update:modelValue')?.length ?? 0
    const valueEvents = wrapper.emitted('update:value')?.length ?? 0

    api.setDateValue(new Date(2020, 4, 6, 10, 15, 45))
    await nextTick()

    expect(api.getValue()).toBe('10-15')
    expect(wrapper.get('input').element.value).toBe('10:15:45 AM')
    expect(inputBase.vm.getLastValue()).toBe(previousLastValue)
    expect(wrapper.emitted('update:modelValue')?.length ?? 0).toBe(modelValueEvents)
    expect(wrapper.emitted('update:value')?.length ?? 0).toBe(valueEvents)
    wrapper.unmount()
  })

  it('keeps the prior change baseline when setDateValue updates the model', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setDateValue(new Date(2020, 4, 6, 10, 0))
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('10:00 ')
    await wrapper.get('input').trigger('blur')

    expect(api.getValue()).toBe('10:00')
    expect(wrapper.emitted('change')?.[0]?.slice(0, 2)).toEqual(['10:00', true])
    wrapper.unmount()
  })

  it('preserves an invalid dateValue when locale changes with an empty value', async () => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { localeId: 'en-US', displayFormat: 'HH:mm' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const invalidDate = new Date(Number.NaN)
    api.setDateValue(invalidDate)
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0
    const lastValue = wrapper.getComponent(Ui5InputBase).vm.getLastValue()

    await wrapper.setProps({ localeId: 'de-DE' })
    expect(api.getDateValue()).toBe(invalidDate)
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe(lastValue)

    api.setLocaleId('fr-FR')
    expect(api.getDateValue()).toBe(invalidDate)
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe(lastValue)
    wrapper.unmount()
  })

  it('reinitializes locale formatting when setLocaleId receives the current locale', () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { localeId: 'en-US', displayFormat: 'HH:mm', valueFormat: 'HH:mm', modelValue: '09:30' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setPlaceholderSymbol('*')
    expect(api.setLocaleId('en-US')).toBeTruthy()
    expect(api.getPlaceholderSymbol()).toBe('-')
    expect(api.getDateValue()?.getHours()).toBe(9)
    wrapper.unmount()
  })

  it('clears invalid display text when the format changes without a parsed dateValue', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: 'invalid', displayFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getDateValue()).toBeNull()
    expect(wrapper.get('input').element.value).toBe('invalid')
    api.setDisplayFormat('h:mm a')
    await nextTick()
    expect(api.getValue()).toBe('invalid')
    expect(wrapper.get('input').element.value).toBe('')
    await wrapper.setProps({ displayFormat: 'HH:mm:ss' })
    expect(api.getValue()).toBe('invalid')
    expect(wrapper.get('input').element.value).toBe('')
    api.setValue('09:30')
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('09:30:00')
    wrapper.unmount()
  })

  it('does not revalidate an empty value when the value format changes', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '', displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const dateEvents = wrapper.emitted('update:dateValue')?.length ?? 0

    api.setValueFormat('HH-mm')
    await nextTick()

    expect(api.getDateValue()).toBeNull()
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateEvents)
    wrapper.unmount()
  })

  it('formats the reparsed value into displayFormat when detached', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '9 PM', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(api.getDateValue()).toBeNull()
    expect(wrapper.get('input').element.value).toBe('9 PM')

    api.setValueFormat('h a')
    await nextTick()

    expect(api.getValue()).toBe('21:00')
    expect(api.getDateValue()?.getHours()).toBe(21)
    expect(wrapper.get('input').element.value).toBe('21:00')
    expect(wrapper.emitted('update:modelValue')).toEqual([['21:00']])
    wrapper.unmount()
  })

  it('updates only the display when valueFormat changes in the active DOM', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '9 PM', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setValueFormat('h a')
    await nextTick()

    expect(api.getValue()).toBe('9 PM')
    expect(api.getDateValue()?.getHours()).toBe(21)
    expect(wrapper.get('input').element.value).toBe('21:00')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('9 PM')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('accepts DateTimeField date properties created in another frame', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const foreignDate = runInNewContext('new Date(2020, 4, 6, 14, 5, 9)') as Date

    expect(foreignDate instanceof Date).toBe(false)
    api.setDateValue(foreignDate)
    expect(api.getDateValue()).toBe(foreignDate)
    expect(api.getValue()).toBe('14:05:09')
    const invalidDate = new Date(Number.NaN)
    api.setDateValue(invalidDate)
    expect(api.getDateValue()).toBe(invalidDate)
    expect(api.getValue()).toBe('')
    expect(api.getFormFormattedValue()).toBe('')
    expect(() => api.setDateValue({ getTime: () => 0 } as unknown as Date)).toThrow('must be a Date or null')
    api.setDateValue(foreignDate)
    api.setDateValue()
    expect(api.getDateValue()).toBeNull()
    expect(api.getValue()).toBe('')
    api.setDateValue(foreignDate)

    api.setValue('')
    api.setInitialFocusedDateValue(foreignDate)
    await wrapper.get('.sapMInputBaseIcon').trigger('click')
    await nextTick()
    expect(wrapper.findComponent(Ui5TimePickerClocks).props('value')).toBe('14:05:00')
    api.setInitialFocusedDateValue()
    expect(api.getInitialFocusedDateValue()).toBeNull()
    const invalidInitialFocus = new Date(Number.NaN)
    api.setInitialFocusedDateValue(invalidInitialFocus)
    expect(api.getInitialFocusedDateValue()).toBe(invalidInitialFocus)
    wrapper.unmount()
  })

  it('uses OpenUI5 deep equality for setDateValue Date instances', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const originalDate = new Date(2020, 4, 6, 14, 5, 9)
    api.setDateValue(originalDate)
    await nextTick()

    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0
    const modelValueEvents = wrapper.emitted('update:modelValue')?.length ?? 0
    const valueEvents = wrapper.emitted('update:value')?.length ?? 0
    const equalDate = new Date(2020, 4, 6, 14, 5, 9)
    api.setDateValue(equalDate)
    await nextTick()

    expect(api.getDateValue()).toBe(originalDate)
    expect(wrapper.emitted('update:dateValue')).toHaveLength(dateValueEvents)
    expect(wrapper.emitted('update:modelValue')?.length ?? 0).toBe(modelValueEvents)
    expect(wrapper.emitted('update:value')?.length ?? 0).toBe(valueEvents)

    const equalDateFromAnotherRealm = runInNewContext('new Date(2020, 4, 6, 14, 5, 9)') as Date
    api.setDateValue(equalDateFromAnotherRealm)
    await nextTick()
    expect(api.getDateValue()).toBe(equalDateFromAnotherRealm)
    expect(wrapper.emitted('update:dateValue')).toHaveLength(dateValueEvents + 1)
    wrapper.unmount()
  })

  it('ignores a controlled dateValue update with the same timestamp', async () => {
    const originalDate = new Date(2020, 4, 6, 14, 5, 9)
    const wrapper = mount(Ui5TimePicker, { props: { dateValue: originalDate, displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0
    const modelValueEvents = wrapper.emitted('update:modelValue')?.length ?? 0

    await wrapper.setProps({ dateValue: new Date(originalDate.getTime()) })

    expect(api.getDateValue()).toBe(originalDate)
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    expect(wrapper.emitted('update:modelValue')?.length ?? 0).toBe(modelValueEvents)
    wrapper.unmount()
  })

  it('accepts an invalid Date from the controlled dateValue prop', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { dateValue: new Date(2020, 4, 6, 14, 5, 9), displayFormat: 'HH:mm' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const invalidDate = new Date(Number.NaN)

    await wrapper.setProps({ dateValue: invalidDate })

    expect(api.getDateValue()).toBe(invalidDate)
    expect(api.getValue()).toBe('')
    expect(wrapper.get('input').element.value).toBe('')
    expect(wrapper.emitted('update:dateValue')?.at(-1)).toEqual([invalidDate])
    wrapper.unmount()
  })

  it('uses initialFocusedDateValue to seed an empty picker without changing its value', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const initialFocus = new Date(2026, 3, 15, 9, 30)
    expect(api.getInitialFocusedDateValue()).toBeNull()
    api.setInitialFocusedDateValue(initialFocus)
    expect(api.getInitialFocusedDateValue()).toBe(initialFocus)
    expect(wrapper.emitted('update:initialFocusedDateValue')).toEqual([[initialFocus]])

    await wrapper.get('.sapMInputBaseIcon').trigger('click')
    await nextTick()
    expect(wrapper.findComponent(Ui5TimePickerClocks).props('value')).toBe('09:30:00')
    expect(wrapper.get('input').element.value).toBe('')
    expect(api.getValue()).toBe('')
    expect(api.getDateValue()).toBeNull()
    wrapper.unmount()
  })

  it('reacts to controlled initialFocusedDateValue changes', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    await wrapper.setProps({ initialFocusedDateValue: new Date(2026, 3, 15, 13, 45) })
    await wrapper.get('.sapMInputBaseIcon').trigger('click')
    await nextTick()
    expect(wrapper.findComponent(Ui5TimePickerClocks).props('value')).toBe('13:45:00')
    expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).getValue()).toBe('')
    wrapper.unmount()
  })

  it('keeps a valid current value ahead of initialFocusedDateValue', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: {
        modelValue: '10:15',
        displayFormat: 'HH:mm',
        initialFocusedDateValue: new Date(2026, 3, 15, 13, 45),
      },
    })
    await wrapper.get('.sapMInputBaseIcon').trigger('click')
    await nextTick()
    expect(wrapper.findComponent(Ui5TimePickerClocks).props('value')).toBe('10:15:00')
    expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).getValue()).toBe('10:15')
    wrapper.unmount()
  })

  it('binds value through a typed model and synchronizes both directions', async () => {
    const model = reactive({
      time: new Date(1970, 0, 1, 10, 15),
      getProperty(path: string) { return path === '/time' ? this.time : undefined },
      setProperty(path: string, value: unknown) {
        if (path === '/time')
          this.time = value as Date
      },
    })
    const type = {
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.setModel(model).bindProperty('value', { path: '/time', type })
    expect(api.getValue()).toBe('10:15')
    expect(api.getBindingInfo('value')?.path).toBe('/time')
    expect(api.isBound('value')).toBe(true)

    await wrapper.get('input').setValue('11:45')
    await wrapper.get('input').trigger('blur')
    await nextTick()
    expect(model.time.getHours()).toBe(11)
    expect(model.time.getMinutes()).toBe(45)
    expect(api.getDateValue()?.getHours()).toBe(11)

    api.setValue('12:10')
    expect(model.time.getHours()).toBe(12)
    expect(model.time.getMinutes()).toBe(10)

    model.time = new Date(1970, 0, 1, 14, 20)
    await nextTick()
    expect(api.getValue()).toBe('14:20')
    expect(wrapper.get('input').element.value).toBe('14:20')

    api.unbindProperty('value')
    expect(api.isBound()).toBe(false)
    expect(api.getValue()).toBe('')
    wrapper.unmount()
  })

  it('binds inherited InputBase properties through the TimePicker API', async () => {
    const model = reactive({ editable: true, valueState: 'Error' as 'Error' | 'Warning', valueStateText: 'Invalid time' })
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setModel(model)
      .bindProperty('editable', { path: '/editable' })
      .bindProperty('valueState', { path: '/valueState' })
      .bindProperty('valueStateText', { path: '/valueStateText' })
    await nextTick()

    expect(api.getEditable()).toBe(true)
    expect(api.getValueState()).toBe('Error')
    expect(api.getValueStateText()).toBe('Invalid time')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
    expect(api.getBindingInfo('editable')?.path).toBe('/editable')
    expect(api.isBound()).toBe(true)

    model.editable = false
    await nextTick()
    expect(api.getEditable()).toBe(false)
    expect(wrapper.get('input').attributes('readonly')).toBeDefined()

    model.editable = true
    model.valueState = 'Warning'
    await nextTick()
    expect(api.getEditable()).toBe(true)
    expect(api.getValueState()).toBe('Warning')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperWarning')

    api.unbindProperty('editable')
    api.unbindProperty('valueState')
    api.unbindProperty('valueStateText')
    expect(api.isBound()).toBe(false)
    expect(api.getEditable()).toBe(true)
    expect(api.getValueState()).toBe('None')
    wrapper.unmount()
  })

  it('binds DateTimeField dateValue to a model in both directions', async () => {
    const model = reactive({ time: new Date(1970, 0, 1, 10, 15) })
    const type = {
      formatValue: (value: unknown) => value as Date,
      parseValue: (value: unknown) => value as Date,
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setModel(model).bindProperty('dateValue', { path: '/time', type })
    await nextTick()
    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getValue()).toBe('10:15')
    expect(api.getBindingInfo('dateValue')?.path).toBe('/time')
    expect(api.isBound('dateValue')).toBe(true)

    model.time = new Date(1970, 0, 1, 11, 20)
    await nextTick()
    expect(api.getDateValue()?.getHours()).toBe(11)
    expect(api.getValue()).toBe('11:20')

    api.setDateValue(new Date(1970, 0, 1, 12, 45))
    await nextTick()
    expect(model.time.getHours()).toBe(12)
    expect(model.time.getMinutes()).toBe(45)

    api.unbindProperty('dateValue')
    expect(api.isBound('dateValue')).toBe(false)
    expect(api.getDateValue()).toBeNull()
    wrapper.unmount()
  })

  it('uses a bound date type output pattern for the input and time sliders', async () => {
    const type = {
      getOutputPattern: () => 'h:mm a',
      formatValue: (value: unknown) => {
        const date = value as Date
        const hour = date.getHours() % 12 || 12
        return `${hour}:${String(date.getMinutes()).padStart(2, '0')} ${date.getHours() < 12 ? 'AM' : 'PM'}`
      },
      parseValue: (value: unknown) => {
        const match = /^(\d{1,2}):(\d{2})\s(AM|PM)$/i.exec(String(value))
        if (!match)
          throw new TypeError('Invalid time')
        const hour = Number(match[1]) % 12 + (match[3]?.toUpperCase() === 'PM' ? 12 : 0)
        return new Date(1970, 0, 1, hour, Number(match[2]))
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(1970, 0, 1, 10, 15), type })
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('10:15 AM')

    await wrapper.get('[aria-label="Open Picker"]').trigger('click')
    await nextTick()
    const clocks = wrapper.findComponent(Ui5TimePickerClocks)
    expect(clocks.props('displayFormat')).toBe('h:mm a')
    clocks.vm.$emit('update:value', '10:45:00')
    document.body.querySelector<HTMLElement>('.ui5-vue-timepicker-popup .sapMPopoverFooter button:first-child')?.click()
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(api.getValue()).toBe('10:45 AM')
    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getDateValue()?.getMinutes()).toBe(45)
    wrapper.unmount()
  })

  it('keeps UTC-bound wall time local in dateValue and formats dateValue setters as UTC', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      oFormatOptions: { UTC: true },
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        return new Date(Date.UTC(1970, 0, 1, hour, minute))
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(Date.UTC(1970, 0, 1, 10, 15)), type })
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('10:15')
    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getDateValue()?.getMinutes()).toBe(15)
    expect(api.getFormFormattedValue()).toBe('10:15')

    api.setDateValue(new Date(1970, 0, 1, 14, 25))
    await nextTick()
    expect(api.getValue()).toBe('14:25')
    expect(wrapper.get('input').element.value).toBe('14:25')
    expect(api.getFormFormattedValue()).toBe('14:25')
    wrapper.unmount()
  })

  it('keeps date-only bound times local when the binding type parses UTC dates', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      oConstraints: { isDateOnly: true },
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        return new Date(Date.UTC(1970, 0, 1, hour, minute))
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(Date.UTC(1970, 0, 1, 10, 15)), type })
    await nextTick()

    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getDateValue()?.getMinutes()).toBe(15)
    expect(wrapper.get('input').element.value).toBe('10:15')

    api.setDateValue(new Date(1970, 0, 1, 14, 25))
    await nextTick()
    expect(api.getValue()).toBe('14:25')
    expect(api.getFormFormattedValue()).toBe('14:25')
    wrapper.unmount()
  })

  it('reparses bound types that return model strings with their DateTimeBase formatter', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      oFormatOptions: { UTC: true },
      getFormat: () => ({
        oFormatOptions: { pattern: 'HH:mm' },
        parse(value: string) {
          const [hour, minute] = value.split(':').map(Number)
          return new Date(Date.UTC(1970, 0, 1, hour, minute))
        },
      }),
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const time = String(value)
        return `1970-01-01T${time}:00Z`
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(Date.UTC(1970, 0, 1, 10, 15)), type })
    await nextTick()

    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getDateValue()?.getMinutes()).toBe(15)
    expect(wrapper.get('input').element.value).toBe('10:15')

    api.setValue('11:25')
    expect(api.getDateValue()?.getHours()).toBe(11)
    expect(api.getDateValue()?.getMinutes()).toBe(25)
    wrapper.unmount()
  })

  it('formats timestamp-source bindings through their OData type formatter', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      oFormatOptions: { UTC: true, source: { pattern: 'timestamp' } },
      getFormat: () => ({
        oFormatOptions: { pattern: 'HH:mm' },
        parse(value: string) {
          const [hour, minute] = value.split(':').map(Number)
          return new Date(Date.UTC(1970, 0, 1, hour, minute))
        },
      }),
      formatValue(value: unknown) {
        const date = new Date(value as Date | number)
        return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        return `1970-01-01T${String(value)}:00Z`
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(Date.UTC(1970, 0, 1, 10, 15)), type })
    await nextTick()

    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getDateValue()?.getMinutes()).toBe(15)
    expect(wrapper.get('input').element.value).toBe('10:15')
    expect(api.getFormFormattedValue()).toBe('10:15')

    api.setValue('11:25')
    expect(api.getDateValue()?.getHours()).toBe(11)
    expect(api.getDateValue()?.getMinutes()).toBe(25)
    expect(api.getFormFormattedValue()).toBe('11:25')
    wrapper.unmount()
  })

  it('preserves a focused edit when the bound model changes', async () => {
    const model = reactive({
      time: new Date(1970, 0, 1, 9, 30),
      getProperty(path: string) { return path === '/time' ? this.time : undefined },
      setProperty(path: string, value: unknown) {
        if (path === '/time')
          this.time = value as Date
      },
    })
    const type = {
      getOutputPattern: () => 'HH:mm',
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.setModel(model).bindProperty('value', { path: '/time', type })
    await nextTick()
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('10:15')

    model.time = new Date(1970, 0, 1, 11, 20)
    await nextTick()
    expect(api.getValue()).toBe('11:20')
    expect(wrapper.get('input').element.value).toBe('10:15')

    await wrapper.get('input').trigger('blur')
    await nextTick()
    expect(model.time.getHours()).toBe(10)
    expect(model.time.getMinutes()).toBe(15)
    wrapper.unmount()
  })

  it('trims and formats typed values through the active bound type on blur', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(1970, 0, 1, 9, 30), type })
    await nextTick()

    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue(' 9:30 ')
    await wrapper.get('input').trigger('blur')
    await nextTick()

    expect(api.getValue()).toBe('09:30')
    expect(wrapper.get('input').element.value).toBe('09:30')
    expect(wrapper.emitted('change')).toBeUndefined()
    wrapper.unmount()
  })

  it('discards a stale asynchronous typed parse after a newer bound value arrives', async () => {
    let resolveStaleParse!: (value: unknown) => void
    const type = {
      getOutputPattern: () => 'HH:mm',
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        if (String(value) === '10:00')
          return new Promise((resolve) => { resolveStaleParse = resolve })
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(1970, 0, 1, 9, 30), type })
    await nextTick()
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('10:00')
    await wrapper.get('input').trigger('blur')
    api.setValue('11:00')
    resolveStaleParse(new Date(1970, 0, 1, 10, 0))
    await Promise.resolve()
    await nextTick()
    expect(api.getDateValue()?.getHours()).toBe(11)
    expect(api.getDateValue()?.getMinutes()).toBe(0)
    expect(wrapper.get('input').element.value).toBe('11:00')
    wrapper.unmount()
  })

  it('formats reparsed DateTimeField values when the control is detached', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: {
        modelValue: '09:30',
        displayFormat: 'h:mm a',
        valueFormat: 'HH:mm',
      },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0
    api.setValueFormat('h:mm a')
    await nextTick()
    expect(api.getValue()).toBe('9:30 AM')
    expect(api.getValueFormat()).toBe('h:mm a')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    expect(wrapper.get('input').element.value).toBe('9:30 AM')
    expect(api.getAccessibilityInfo().description).toBe('9:30 AM')
    expect(wrapper.emitted('update:valueFormat')).toEqual([['h:mm a']])
    wrapper.unmount()
  })

  it('formats a fallback-parsed value when the control is detached', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'h:mm a', valueFormat: 'HH:mm' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0

    api.setValueFormat('HH-mm')
    await nextTick()

    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getValue()).toBe('9:30 AM')
    expect(wrapper.get('input').element.value).toBe('9:30 AM')
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    expect(api.getAccessibilityInfo().description).toBe('9:30 AM')
    wrapper.unmount()
  })

  it('uses TimeFormat fallback when the controlled valueFormat does not match', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'h:mm a', valueFormat: 'HH:mm' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0

    await wrapper.setProps({ valueFormat: 'HH-mm' })

    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getValue()).toBe('09:30')
    expect(wrapper.get('input').element.value).toBe('9:30 AM')
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    expect(api.getAccessibilityInfo().description).toBe('9:30 AM')
    wrapper.unmount()
  })

  it('retains dateValue when a new valueFormat rejects the value', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: {
        modelValue: '09 o\'clock 30',
        displayFormat: 'HH:mm',
        valueFormat: 'HH \'o\'\'clock\' mm',
        localeId: 'en-US',
        maskMode: 'Off',
      },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getDateValue()?.getMinutes()).toBe(30)
    api.setValueFormat('HH:mm')
    await nextTick()

    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getValue()).toBe('09 o\'clock 30')
    expect(api.getFormFormattedValue()).toBe('09:30')
    wrapper.unmount()
  })

  it('keeps a controlled valueFormat update on the active DOM path', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '9:30', displayFormat: 'HH:mm', valueFormat: 'H:mm', maskMode: 'Off' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    await wrapper.setProps({ valueFormat: 'HH:mm' })

    expect(api.getValue()).toBe('9:30')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(wrapper.get('input').element.value).toBe('09:30')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('09:30')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('fires change when the committed input normalizes after a valueFormat change', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '9:30', displayFormat: 'HH:mm', valueFormat: 'H:mm', maskMode: 'Off' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setValueFormat('HH:mm')
    await nextTick()
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('9:30')
    await wrapper.get('input').trigger('blur')

    expect(api.getValue()).toBe('09:30')
    expect(wrapper.emitted('change')?.[0]?.slice(0, 2)).toEqual(['09:30', true])
    wrapper.unmount()
  })

  it('caches the formatted display text after committing a different valueFormat', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09-30', displayFormat: 'HH:mm', valueFormat: 'HH-mm', maskMode: 'Off' },
    })
    const input = wrapper.get('input')

    await input.trigger('focus')
    await input.setValue('9:30')
    await input.trigger('blur')

    expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).getValue()).toBe('09-30')
    expect(input.element.value).toBe('09:30')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('09:30')
    wrapper.unmount()
  })

  it('updates InputBase lastValue when the TimePicker displayFormat setter changes', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setDisplayFormat('h:mm a')
    await nextTick()
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('9:30 AM')
    wrapper.unmount()
  })

  it('refreshes locale formatters without changing the model value', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', valueFormat: 'HH:mm', localeId: 'en-US' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.get('input').element.value).toBe('9:30:00 AM')
    expect(api.getLocaleId()).toBe('en-US')
    api.setLocaleId('de-DE')
    await nextTick()
    expect(api.getLocaleId()).toBe('de-DE')
    expect(api.getValue()).toBe('09:30')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(wrapper.get('input').element.value).toBe('09:30:00')
    expect(wrapper.getComponent(Ui5InputBase).vm.getLastValue()).toBe('09:30:00')
    expect(wrapper.emitted('update:localeId')).toEqual([['de-DE']])

    await wrapper.setProps({ localeId: 'fr-FR' })
    expect(api.getLocaleId()).toBe('fr-FR')
    expect(api.getValue()).toBe('09:30')
    expect(wrapper.get('input').element.value).toBe('09:30:00')
    wrapper.unmount()
  })

  it('parses and formats localized digits with a custom time pattern', async () => {
    const localizedTime = (hour: number, minute: number) => {
      const digits = new Intl.NumberFormat('ar-EG', { useGrouping: false, minimumIntegerDigits: 2 })
      return `${digits.format(hour)}:${digits.format(minute)}`
    }
    const wrapper = mount(Ui5TimePicker, {
      props: {
        modelValue: localizedTime(9, 30),
        displayFormat: 'HH:mm',
        valueFormat: 'HH:mm',
        localeId: 'ar-EG',
        maskMode: 'Off',
      },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.get('input').element.value).toBe(localizedTime(9, 30))
    expect(api.getDateValue()?.getHours()).toBe(9)
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue(localizedTime(10, 45))
    await wrapper.get('input').trigger('blur')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([localizedTime(10, 45)])
    expect(api.getDateValue()?.getHours()).toBe(10)
    expect(api.getDateValue()?.getMinutes()).toBe(45)
    wrapper.unmount()
  })

  it('opens the time slider, confirms a value and closes on Escape', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    await wrapper.get('[aria-label="Open Picker"]').trigger('click')
    await nextTick()
    expect(document.body.querySelector('.sapMTPClocksContainer')).not.toBeNull()
    expect(wrapper.emitted('open')).toHaveLength(1)
    document.body.querySelector<HTMLElement>('.ui5-vue-timepicker-popup .sapMTPCClocks')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    document.body.querySelector<HTMLElement>('.ui5-vue-timepicker-popup .sapMPopoverFooter button:first-child')?.click()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['08:30'])
    await wrapper.get('[aria-label="Open Picker"]').trigger('click')
    document.body.querySelector<HTMLElement>('.ui5-vue-timepicker-popup .sapMTPCClocks')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-timepicker-popup')).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('input').element)
    wrapper.unmount()
  })

  it('does not open while disabled and preserves the value on cancel', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', enabled: false } })
    expect(wrapper.get('input').attributes('disabled')).toBeDefined()
    const affordance = wrapper.get('[aria-label="Open Picker"]')
    expect(affordance.attributes('aria-disabled')).toBe('true')
    await affordance.trigger('click')
    expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('keeps the clock picker and icon above SAP’s 320px high-zoom threshold', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 321 })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30' } })
    try {
      expect(wrapper.find('.sapMInputBaseIconEvents').exists()).toBe(true)
      await wrapper.get('.sapMInputBaseIconEvents').trigger('click')
      await nextTick()
      expect(document.querySelector('.ui5-vue-timepicker-popup .sapMTPCClocks')).not.toBeNull()
      expect(document.querySelector('.ui5-vue-timepicker-numeric-popup')).toBeNull()
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('switches to the numeric picker at SAP’s 320px high-zoom threshold', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30' } })
    try {
      expect(wrapper.find('.sapMInputBaseIconEvents').exists()).toBe(false)
      await wrapper.get('input').trigger('click')
      await nextTick()
      expect(document.querySelector('.ui5-vue-timepicker-numeric-popup')).not.toBeNull()
      expect(document.querySelector('.ui5-vue-timepicker-popup .sapMTPCClocks')).toBeNull()
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('shows the inherited value-state header in the desktop clock picker', async () => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', valueState: 'Error', valueStateText: 'Choose a valid time' },
    })
    try {
      await (wrapper.vm as unknown as Ui5TimePickerPublicApi).open()
      await nextTick()
      const popup = document.querySelector('.ui5-vue-timepicker-popup')!
      expect(popup.classList).toContain('ui5-vue-timepicker-value-state')
      expect(popup.querySelector('.sapMValueStateHeaderError')?.textContent).toBe('Choose a valid time')
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each(['Error', 'Warning', 'Success', 'Information'] as const)('renders the %s DateTimeField picker state', async (valueState) => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', valueState, valueStateText: `${valueState} time` },
    })
    try {
      await (wrapper.vm as unknown as Ui5TimePickerPublicApi).open()
      await nextTick()
      const popup = document.querySelector('.ui5-vue-timepicker-popup')!
      const header = popup.querySelector('.sapMValueStateHeaderRoot')!
      expect(header.classList).toContain(`sapMValueStateHeader${valueState}`)
      expect(header.textContent).toBe(`${valueState} time`)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses the application language for the default picker value-state text', async () => {
    const originalLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-DE'
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', valueState: 'Error' },
    })
    try {
      await (wrapper.vm as unknown as Ui5TimePickerPublicApi).open()
      await nextTick()
      expect(document.querySelector('.ui5-vue-timepicker-popup .sapMValueStateHeaderText')?.textContent).toBe('Ungültige Eingabe')
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = originalLanguage
    }
  })

  it('does not show a DateTimeField value-state header for text without a state', async () => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', valueState: 'None', valueStateText: 'No active state' },
    })
    try {
      await (wrapper.vm as unknown as Ui5TimePickerPublicApi).open()
      await nextTick()
      const popup = document.querySelector('.ui5-vue-timepicker-popup')!
      expect(popup.classList).not.toContain('ui5-vue-timepicker-value-state')
      expect(popup.querySelector('.sapMValueStateHeaderRoot')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('matches SAP high-zoom numeric entry and commits its segmented time fields', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 300 })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', localeId: 'de-DE' } })
    try {
      expect(wrapper.find('.sapMInputBaseIconEvents').exists()).toBe(false)
      expect(wrapper.get('.sapMTimePicker').classes()).not.toContain('sapMInputBaseHasEndIcons')
      await wrapper.get('input').trigger('click')
      await nextTick()
      expect(document.querySelector('.ui5-vue-timepicker-numeric-popup')).not.toBeNull()
      const fields = document.querySelectorAll<HTMLInputElement>('.sapMTPInputsContainer input')
      expect([...fields].map(field => field.value)).toEqual(['09', '30'])
      expect([...fields].every(field => field.type === 'number')).toBe(true)
      expect(document.activeElement).toBe(fields[0])
      expect(fields[0]?.closest('.sapMInputBase')?.classList).toContain('sapMFocus')
      fields[0]!.value = '10'
      fields[0]!.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      await document.querySelector<HTMLButtonElement>('.sapMPopoverFooter button')?.click()
      await nextTick()
      expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).getValue()).toBe('10:30')
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('matches SAP numeric-entry filtering, segment navigation and bounded keyboard adjustment', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 })
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    try {
      await wrapper.get('input').trigger('click')
      await nextTick()
      const [hours, minutes] = [...document.querySelectorAll<HTMLInputElement>('.sapMTPInputsContainer input')]
      expect(hours).toBeDefined()
      expect(minutes).toBeDefined()

      const invalidKey = new KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true })
      hours!.dispatchEvent(invalidKey)
      expect(invalidKey.defaultPrevented).toBe(true)
      const homeKey = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true })
      hours!.dispatchEvent(homeKey)
      expect(homeKey.defaultPrevented).toBe(true)
      const backspaceKey = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true })
      hours!.dispatchEvent(backspaceKey)
      expect(backspaceKey.defaultPrevented).toBe(false)

      vi.useFakeTimers()
      try {
        hours!.focus()
        hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true }))
        vi.advanceTimersByTime(1000)
        expect(hours!.selectionStart).toBeNull()
        expect(hours!.selectionEnd).toBeNull()
      }
      finally {
        vi.useRealTimers()
      }

      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true }))
      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true, cancelable: true }))
      await nextTick()
      expect(hours!.value).toBe('12')
      expect(document.activeElement).toBe(minutes)

      hours!.focus()
      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: ':', bubbles: true, cancelable: true }))
      expect(document.activeElement).toBe(minutes)
      minutes!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
      await nextTick()
      expect(minutes!.value).toBe('31')

      minutes!.value = '59'
      minutes!.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      minutes!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
      await nextTick()
      expect(minutes!.value).toBe('59')

      minutes!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await nextTick()
      expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).getValue()).toBe('12:59')
      expect(document.querySelector('.ui5-vue-timepicker-numeric-popup')).toBeNull()
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('matches SAP numeric 24:00 entry by disabling lower segments and restoring them when leaving 24', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 })
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '23:45:30', displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss', support2400: true },
    })
    try {
      await wrapper.get('input').trigger('click')
      await nextTick()
      const [hours, minutes, seconds] = [...document.querySelectorAll<HTMLInputElement>('.sapMTPInputsContainer input')]
      expect([hours, minutes, seconds]).toHaveLength(3)

      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true, cancelable: true }))
      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true, cancelable: true }))
      await nextTick()
      expect(hours!.value).toBe('24')
      expect(minutes!.value).toBe('00')
      expect(seconds!.value).toBe('00')
      expect(minutes!.disabled).toBe(true)
      expect(seconds!.disabled).toBe(true)
      expect(document.activeElement).toBe(hours)

      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      await nextTick()
      expect(hours!.value).toBe('23')
      expect(minutes!.value).toBe('45')
      expect(seconds!.value).toBe('30')
      expect(minutes!.disabled).toBe(false)
      expect(seconds!.disabled).toBe(false)

      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true, cancelable: true }))
      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true, cancelable: true }))
      hours!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await nextTick()
      expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).getValue()).toBe('24:00:00')

      await wrapper.get('input').trigger('click')
      await nextTick()
      const reopened = [...document.querySelectorAll<HTMLInputElement>('.sapMTPInputsContainer input')]
      expect(reopened.map(field => field.value)).toEqual(['24', '00', '00'])
      expect(reopened[1]!.disabled).toBe(true)
      expect(reopened[2]!.disabled).toBe(true)
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('shows the localized SAP icon action for current time in high-zoom input mode', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 300 })
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2024, 0, 1, 16, 45))
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', localeId: 'de-DE', showCurrentTimeButton: true },
    })
    try {
      await wrapper.get('input').trigger('click')
      await nextTick()
      const nowButton = document.querySelector<HTMLButtonElement>('.ui5-vue-timepicker-numeric-popup .sapMTPNow')!
      expect(nowButton.getAttribute('aria-label')).toBe('Jetzt')
      expect(nowButton.title).toBe('Jetzt')
      expect(nowButton.querySelector('.sapMBtnIcon')?.getAttribute('data-sap-ui-icon-content')).toBe('\uE012')

      nowButton.click()
      await nextTick()
      expect([...document.querySelectorAll<HTMLInputElement>('.sapMTPInputsContainer input')].map(field => field.value)).toEqual(['16', '45'])
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('renders the DateTimeField value-state header in the high-zoom picker', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 300 })
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', valueState: 'Error', valueStateText: 'Choose a valid time' },
    })
    try {
      await wrapper.get('input').trigger('click')
      await nextTick()
      const popup = document.querySelector('.ui5-vue-timepicker-numeric-popup')!
      const title = popup.querySelector('.sapMPopoverHeader, .ui5-vue-timepicker-phone-header')!
      const valueStateHeader = popup.querySelector('.sapMValueStateHeaderError')!
      expect(valueStateHeader.textContent).toBe('Choose a valid time')
      expect(title.compareDocumentPosition(valueStateHeader) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('renders the DateTimeField value-state header in the desktop clock popup', async () => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', valueState: 'Error', valueStateText: 'Choose a valid time' },
    })
    try {
      await wrapper.get('.sapMInputBaseIconEvents').trigger('click')
      await nextTick()
      const popup = document.querySelector('.ui5-vue-timepicker-popup')!
      expect(popup.classList.contains('ui5-vue-timepicker-value-state')).toBe(true)
      expect(popup.querySelector('.sapMValueStateHeaderError')?.textContent).toBe('Choose a valid time')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('matches clock keyboard adjustment and period shortcuts', async () => {
    const wrapper = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30:15', displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss' },
    })
    await wrapper.get('[aria-label="Open Picker"]').trigger('click')
    await nextTick()
    expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).isOpen()).toBe(true)
    expect(document.activeElement).toBe(document.querySelector('[id$="-clocks-btnH"]'))
    expect(document.querySelector('[id$="-clocks-btnH-inner"]')?.classList.contains('sapMToggleBtnPressed')).toBe(true)
    expect(document.querySelector('[id$="-clocks-btnM-inner"]')?.classList.contains('sapMToggleBtnPressed')).toBe(false)

    const clocks = document.querySelector<HTMLElement>('.sapMTPCClocks')!
    clocks.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }))
    await nextTick()
    expect([...document.querySelectorAll('.sapMTPCButtons [role="spinbutton"] .sapMBtnContent')].map(node => node.textContent)).toEqual(['10', '30', '15'])
    clocks.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', shiftKey: true, bubbles: true }))
    await nextTick()
    expect([...document.querySelectorAll('.sapMTPCButtons [role="spinbutton"] .sapMBtnContent')].map(node => node.textContent)).toEqual(['10', '31', '15'])
    clocks.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', ctrlKey: true, bubbles: true }))
    await nextTick()
    expect([...document.querySelectorAll('.sapMTPCButtons [role="spinbutton"] .sapMBtnContent')].map(node => node.textContent)).toEqual(['10', '31', '16'])
    wrapper.unmount()

    const twelveHour = mount(Ui5TimePicker, {
      attachTo: document.body,
      props: { modelValue: '09:30 AM', displayFormat: 'hh:mm a', valueFormat: 'hh:mm a', localeId: 'en-US' },
    })
    await twelveHour.get('[aria-label="Open Picker"]').trigger('click')
    await nextTick()
    expect(document.querySelectorAll('.ui5-vue-timepicker-popup .sapMSegBBtn')).toHaveLength(2)
    document.querySelector('.sapMTPCClocks')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true }))
    await nextTick()
    expect(document.querySelector('.ui5-vue-timepicker-popup .sapMSegBBtnSel')?.textContent?.trim()).toBe('PM')
    twelveHour.unmount()
  })

  it('keeps the picker affordance in sync with inherited enabled and editable APIs', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.find('[aria-label="Open Picker"]').exists()).toBe(true)
    expect(wrapper.get('input').attributes('aria-haspopup')).toBe('dialog')
    expect((api.getParent() as Ui5TimePickerPublicApi).getId()).toBe(api.getId())
    expect(api.getEnabled()).toBe(true)

    api.setEnabled(false)
    await nextTick()
    expect(wrapper.get('input').attributes('disabled')).toBeDefined()
    expect(wrapper.get('input').attributes('aria-haspopup')).toBeUndefined()
    expect(wrapper.get('[aria-label="Open Picker"]').attributes('aria-disabled')).toBe('true')

    api.setEnabled(true).setEditable(false)
    await nextTick()
    expect(api.getEnabled()).toBe(true)
    expect(api.getEditable()).toBe(false)
    expect(wrapper.get('input').attributes('readonly')).toBeDefined()
    expect(wrapper.get('input').attributes('aria-haspopup')).toBeUndefined()
    // SAP TimePicker#onBeforeRendering: the value help icon is visible only while editable.
    expect(wrapper.find('[aria-label="Open Picker"]').exists()).toBe(false)
    expect(wrapper.get('.sapMTimePicker').classes()).not.toContain('sapMInputBaseHasEndIcons')
    api.setEditable(true)
    await nextTick()
    expect(wrapper.get('input').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('input').attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.find('[aria-label="Open Picker"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('publishes v-model and SAP liveChange values as text is edited', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    await wrapper.get('input').setValue('09:45')
    expect(wrapper.emitted('liveChange')?.[0]).toEqual([{ value: '09:45', previousValue: '09:30' }])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.get('input').trigger('blur')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['09:45'])
    wrapper.unmount()
  })

  it('publishes the masked DOM value from liveChange instead of raw keystrokes', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('0945')

    expect(wrapper.emitted('liveChange')?.[0]).toEqual([{ value: '09:45', previousValue: '09:30' }])
    expect(wrapper.get('input').element.value).toBe('09:45')
    wrapper.unmount()
  })

  it('uses each prior raw DOM draft in successive liveChange events', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
    })
    const input = wrapper.get('input')

    await input.setValue('09:4')
    await input.setValue('09:45')

    expect(wrapper.emitted('liveChange')).toEqual([
      [{ value: '09:4', previousValue: '09:30' }],
      [{ value: '09:45', previousValue: '09:4' }],
    ])
    wrapper.unmount()
  })

  it('updates the draft but suppresses liveChange for input marked invalid', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    input.value = '09:3'
    const event = new Event('input', { bubbles: true })
    Object.defineProperty(event, '_sapui_invalid', { value: true })
    input.dispatchEvent(event)
    await nextTick()

    expect(input.value).toBe('09:3')
    expect(api.getValue()).toBe('09:30')
    expect(wrapper.emitted('liveChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('suppresses change when edited display text formats to the last committed value', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })

    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('9:30')
    await wrapper.get('input').trigger('blur')

    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('keeps the last valid date in the inherited form formatter during invalid editing', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    await wrapper.get('input').setValue('25:90')
    expect(wrapper.get('input').element.value).toBe('25:90')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getFormFormattedValue()).toBe('09:30')
    wrapper.unmount()
  })

  it('clears dateValue when imperative or controlled values are invalid', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setValue('25:90')
    await nextTick()
    expect(api.getValue()).toBe('25:90')
    expect(wrapper.get('input').element.value).toBe('25:90')
    expect(api.getDateValue()).toBeNull()
    expect(api.getFormFormattedValue()).toBe('')

    await wrapper.setProps({ modelValue: '25:91' })
    await nextTick()
    expect(api.getValue()).toBe('25:91')
    expect(api.getDateValue()).toBeNull()
    expect(api.getFormFormattedValue()).toBe('')

    api.setValue('')
    await nextTick()
    expect(api.getDateValue()).toBeNull()
    expect(api.getFormFormattedValue()).toBe('')
    wrapper.unmount()
  })

  it('clears dateValue when a bound type rejects programmatic value text', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        if (hour > 23 || minute > 59)
          throw new RangeError('Invalid time')
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker)
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(1970, 0, 1, 9, 30), type })
    await nextTick()
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0

    api.setValue('25:90')
    await nextTick()

    expect(api.getDateValue()).toBeNull()
    expect(api.getValue()).toBe('25:90')
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents + 1)
    wrapper.unmount()
  })

  it('retains dateValue when a bound type rejects committed user text', async () => {
    const type = {
      getOutputPattern: () => 'HH:mm',
      formatValue(value: unknown) {
        const date = value as Date
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        if (hour > 23 || minute > 59)
          throw new RangeError('Invalid time')
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
    }
    const wrapper = mount(Ui5TimePicker, { props: { maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    api.bindProperty('value', { value: new Date(1970, 0, 1, 9, 30), type })
    await nextTick()
    const originalDateValue = api.getDateValue()
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0

    await wrapper.get('input').setValue('25:90')
    await wrapper.get('input').trigger('blur')

    expect(api.getValue()).toBe('25:90')
    expect(api.getDateValue()).toBe(originalDateValue)
    expect(api.getFormFormattedValue()).toBe('09:30')
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['25:90', false])
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    wrapper.unmount()
  })

  it('retains dateValue when invalid user text is committed on blur', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const dateValueEvents = wrapper.emitted('update:dateValue')?.length ?? 0
    await wrapper.get('input').setValue('25:90')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getFormFormattedValue()).toBe('09:30')
    await wrapper.get('input').trigger('blur')
    expect(api.getValue()).toBe('25:90')
    expect(api.getDateValue()?.getHours()).toBe(9)
    expect(api.getFormFormattedValue()).toBe('09:30')
    expect(api.getAccessibilityInfo().description).toBe('25:90')
    expect(wrapper.emitted('update:dateValue')?.length ?? 0).toBe(dateValueEvents)
    wrapper.unmount()
  })

  it('clears dateValue when the user commits an empty value', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    await wrapper.get('input').setValue('')
    await wrapper.get('input').trigger('blur')

    expect(api.getValue()).toBe('')
    expect(api.getDateValue()).toBeNull()
    expect(wrapper.emitted('update:dateValue')?.at(-1)).toEqual([null])
    wrapper.unmount()
  })

  it('clears dateValue after an invalid programmatic value', () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi

    api.setValue('25:90')

    expect(api.getDateValue()).toBeNull()
    expect(api.getAccessibilityInfo().description).toBe('25:90')
    expect(api.getFormFormattedValue()).toBe('')
    wrapper.unmount()
  })

  it('exposes DateTimeField liveChange attach, fire and detach methods', async () => {
    const wrapper = mount(Ui5TimePicker, { props: { modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const listener = { calls: 0 }
    const handler: Ui5TimePickerEventHandler<typeof listener> = function (event, data) {
      this.calls++
      expect(event.getSource()).toBe(event.target)
      expect(event.target).toHaveProperty('fireLiveChange')
      expect(event.getParameter('previousValue')).toBe('09:30')
      expect(data).toEqual({ source: 'test' })
    }
    api.attachLiveChange({ source: 'test' }, handler, listener)
    await wrapper.get('input').setValue('09:45')
    expect(listener.calls).toBe(1)
    expect(wrapper.emitted('liveChange')?.[0]).toEqual([{ value: '09:45:--', previousValue: '09:30' }])
    api.detachLiveChange(handler, listener)
    api.fireLiveChange({ value: '10:00', previousValue: '09:45' })
    expect(listener.calls).toBe(1)
    wrapper.unmount()
  })

  it('fires UI5 afterValueHelpOpen and afterValueHelpClose after popup lifecycle updates', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { modelValue: '09:30' } })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    const events: string[] = []
    api.attachAfterValueHelpOpen(event => events.push(`${event.getId()}:${event.getParameters().value ?? ''}`))
    api.attachAfterValueHelpClose(event => events.push(`${event.getId()}:${event.getSource() === event.target}`))
    await wrapper.get('[aria-label="Open Picker"]').trigger('click')
    await nextTick()
    expect(events).toEqual(['afterValueHelpOpen:'])
    expect(wrapper.emitted('afterValueHelpOpen')).toHaveLength(1)
    await wrapper.get('[aria-label="Open Picker"]').trigger('click')
    await nextTick()
    expect(events).toEqual(['afterValueHelpOpen:', 'afterValueHelpClose:true'])
    expect(wrapper.emitted('afterValueHelpClose')).toHaveLength(1)
    wrapper.unmount()
  })

  it('fires change with OpenUI5-style validity when edited input loses focus', async () => {
    const valid = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm' } })
    await valid.get('input').trigger('focus')
    await valid.get('input').setValue('10:15')
    await valid.get('input').trigger('blur')
    expect(valid.emitted('change')?.[0]?.slice(0, 2)).toEqual(['10:15', true])
    valid.unmount()

    const invalid = mount(Ui5TimePicker, { props: { modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', maskMode: 'Off' } })
    await invalid.get('input').trigger('focus')
    await invalid.get('input').setValue('25:15')
    await invalid.get('input').trigger('blur')
    expect(invalid.emitted('change')?.[0]?.slice(0, 2)).toEqual(['25:15', false])
    expect((invalid.vm as unknown as Ui5TimePickerPublicApi).getDateValue()?.getHours()).toBe(9)
    invalid.unmount()

    const twelveHour = mount(Ui5TimePicker, { props: { modelValue: '9:30 AM', displayFormat: 'h:mm a', valueFormat: 'h:mm a', localeId: 'en-US' } })
    await twelveHour.get('input').trigger('focus')
    await twelveHour.get('input').setValue('12:15 PM')
    await twelveHour.get('input').trigger('blur')
    expect(twelveHour.emitted('change')?.[0]?.slice(0, 2)).toEqual(['12:15 PM', true])
    twelveHour.unmount()

    const endOfDay = mount(Ui5TimePicker, { props: { modelValue: '23:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', support2400: true } })
    await endOfDay.get('input').trigger('focus')
    await endOfDay.get('input').setValue('24:00')
    await endOfDay.get('input').trigger('blur')
    expect(endOfDay.emitted('change')?.[0]?.slice(0, 2)).toEqual(['24:00', true])
    endOfDay.unmount()
  })

  it('parses and formats DateFormat k and K hour tokens', async () => {
    const oneBased = mount(Ui5TimePicker, {
      props: { modelValue: '24:15', displayFormat: 'k:mm', valueFormat: 'k:mm', maskMode: 'Off' },
    })
    const oneBasedApi = oneBased.vm as unknown as Ui5TimePickerPublicApi
    expect(oneBasedApi.getDateValue()?.getHours()).toBe(0)
    expect(oneBasedApi.getDateValue()?.getMinutes()).toBe(15)
    await oneBased.get('input').trigger('focus')
    await oneBased.get('input').setValue('24:30')
    await oneBased.get('input').trigger('blur')
    expect(oneBased.emitted('change')?.[0]?.slice(0, 2)).toEqual(['24:30', true])
    oneBased.unmount()

    const zeroBased = mount(Ui5TimePicker, {
      props: { modelValue: '1:15 PM', displayFormat: 'K:mm a', valueFormat: 'K:mm a', localeId: 'en-US' },
    })
    const zeroBasedApi = zeroBased.vm as unknown as Ui5TimePickerPublicApi
    expect(zeroBasedApi.getDateValue()?.getHours()).toBe(13)
    expect(zeroBasedApi.getDateValue()?.getMinutes()).toBe(15)
    zeroBased.unmount()
  })

  it('normalizes DateFormat whitespace, RTL marks, and dash delimiters while parsing', async () => {
    const spaced = mount(Ui5TimePicker, {
      props: { modelValue: '9:30 PM', displayFormat: 'h:mm a', valueFormat: 'h:mm a', localeId: 'en-US' },
    })
    await spaced.get('input').trigger('focus')
    await spaced.get('input').setValue('9:30   PM')
    await spaced.get('input').trigger('blur')
    expect(spaced.emitted('change')).toBeUndefined()
    spaced.unmount()

    const dashed = mount(Ui5TimePicker, {
      props: { modelValue: '09-30', displayFormat: 'HH-mm', valueFormat: 'HH-mm', maskMode: 'Off' },
    })
    await dashed.get('input').trigger('focus')
    await dashed.get('input').setValue('09\u200F–30')
    await dashed.get('input').trigger('blur')
    expect(dashed.emitted('change')).toBeUndefined()
    expect((dashed.vm as unknown as Ui5TimePickerPublicApi).getDateValue()?.getMinutes()).toBe(30)
    dashed.unmount()
  })

  it('accepts OpenUI5 AM/PM punctuation variants for English input', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '9:30 PM', displayFormat: 'h:mm a', valueFormat: 'h:mm a', localeId: 'en-US' },
    })
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('9:30 p.m.')
    await wrapper.get('input').trigger('blur')
    expect(wrapper.emitted('change')).toBeUndefined()
    expect((wrapper.vm as unknown as Ui5TimePickerPublicApi).getDateValue()?.getHours()).toBe(21)
    wrapper.unmount()
  })

  it('formats and parses flexible DateFormat day periods', async () => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: '2:30 in the afternoon', displayFormat: 'h:mm B', valueFormat: 'h:mm B', localeId: 'en-US' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.get('input').element.value).toBe('2:30 in the afternoon')
    expect(api.getDateValue()?.getHours()).toBe(14)
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('6:45 in the evening')
    await wrapper.get('input').trigger('blur')
    expect(wrapper.emitted('change')?.[0]?.[1]).toBe(true)
    expect(api.getDateValue()?.getHours()).toBe(18)
    expect(api.getDateValue()?.getMinutes()).toBe(45)
    wrapper.unmount()
  })

  it.each([
    ['2:30 昼', 14],
    ['12:00 正午', 12],
    ['12:00 真夜中', 0],
  ])('matches pinned Japanese CLDR flexible day periods for %s', (value, expectedHour) => {
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: value, displayFormat: 'h:mm B', valueFormat: 'h:mm B', localeId: 'ja-JP' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.get('input').element.value).toBe(value)
    expect(api.getDateValue()?.getHours()).toBe(expectedHour)
    wrapper.unmount()
  })

  it.each(['de-DE', 'ar-EG'])('round-trips flexible DateFormat day periods for %s', (localeId) => {
    const date = new Date(2000, 0, 1, 14, 30)
    const intl = new Intl.DateTimeFormat(localeId, { hour: 'numeric', minute: 'numeric', hourCycle: 'h12', dayPeriod: 'long' })
    const parts = intl.formatToParts(date)
    const hour = parts.find(part => part.type === 'hour')?.value
    const minute = parts.find(part => part.type === 'minute')?.value
    const period = parts.find(part => part.type === 'dayPeriod')?.value
    const input = `${hour}:${minute} ${period}`
    const wrapper = mount(Ui5TimePicker, {
      props: { modelValue: input, displayFormat: 'h:mm BBBB', valueFormat: 'h:mm BBBB', localeId },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerPublicApi
    expect(wrapper.get('input').element.value).toBe(input)
    expect(api.getDateValue()?.getHours()).toBe(14)
    expect(api.getDateValue()?.getMinutes()).toBe(30)
    wrapper.unmount()
  })
})

describe('sap.m.TimePicker 1.153 popup ids', () => {
  it('renders the ResponsivePopover, clocks and footer ids of the real TimePicker', async () => {
    const wrapper = mount(Ui5TimePicker, { attachTo: document.body, props: { id: 'rtp', modelValue: '14:25:00', displayFormat: 'HH:mm:ss', valueFormat: 'HH:mm:ss', showCurrentTimeButton: true } })
    await wrapper.get('[aria-label="Open Picker"]').trigger('click')
    await nextTick()
    const popup = document.getElementById('rtp-RP-popover')!
    expect(popup).not.toBeNull()
    expect(document.getElementById('rtp-clocks')?.classList.contains('sapMTPClocksContainer')).toBe(true)
    expect(document.getElementById('rtp-clocks-btnH')).not.toBeNull()
    expect(document.getElementById('rtp-clocks-now')?.classList.contains('sapMTPNow')).toBe(true)
    expect(document.getElementById('rtp-clocks-clockH')?.classList.contains('sapMTPClock')).toBe(true)
    expect(document.getElementById('rtp-OK')?.textContent?.trim()).toBe('OK')
    expect(document.getElementById('rtp-Cancel')?.textContent?.trim()).toBe('Cancel')
    expect(document.getElementById('rtp-RP-footer')).not.toBeNull()
    wrapper.unmount()
  })
})
