import type { Ui5TimePickerSlidersEvent, Ui5TimePickerSlidersPublicApi } from '../../packages/ui5-vue/src/ui5TimePickerSliders'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5TimePickerSliders from '../../packages/ui5-vue/src/Ui5TimePickerSliders.vue'
import { ui5TimePickerSlidersMetadata } from '../../packages/ui5-vue/src/ui5TimePickerSlidersMetadata'

describe('sap.m.TimePickerSliders', () => {
  it('renders columns and minute steps from the display format', () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { id: 'time-sliders', value: '09:30 AM', displayFormat: 'hh:mm a', minutesStep: 15, localeId: 'en-US' },
    })

    expect(wrapper.classes()).toContain('sapMTimePickerContainer')
    expect(wrapper.findAll('.sapMTimePickerSlider')).toHaveLength(3)
    expect(new Set(wrapper.findAll('.sapMTimePickerSlider')[1]?.findAll('.sapMTimePickerItem').map(item => item.text()))).toEqual(new Set(['00', '15', '30', '45']))
    expect(wrapper.findAll('.sapMTimePickerSlider')[1]?.find('.sapMTimePickerItemSelected').text()).toBe('30')
    expect((wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi).getMetadata()).toBe(ui5TimePickerSlidersMetadata)
    wrapper.unmount()
  })

  it('selects cyclically by keyboard and fires SAP change event parameters', async () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: '09:30', valueFormat: 'HH:mm', displayFormat: 'HH:mm', localeId: 'de-DE' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi

    await wrapper.get('.sapMTPColumn').trigger('focusin')
    await wrapper.get('.sapMTPColumn').trigger('keydown', { key: 'ArrowDown' })
    expect(api.getTimeValues().getHours()).toBe(10)
    expect(wrapper.emitted('change')).toBeUndefined()
    await wrapper.get('.sapMTPColumn').trigger('focusout')

    expect(api.getValue()).toBe('10:30')
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['10:30'])
    const event = wrapper.emitted('change')?.[0]?.[0] as Ui5TimePickerSlidersEvent
    expect(event.type).toBe('change')
    expect(event.getId()).toBe('change')
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getParameters()).toEqual({ value: '10:30' })
    wrapper.unmount()
  })

  it('includes 24:00 only when support2400 is enabled and exposes its time value', () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: '24:00', valueFormat: 'HH:mm', displayFormat: 'HH:mm', support2400: true },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    const hourOptions = wrapper.findAll('.sapMTimePickerSlider')[0]?.findAll('.sapMTimePickerItem') ?? []

    expect(wrapper.get('.sapMTimePickerItemSelected').text()).toBe('24')
    expect(new Set(hourOptions.map(item => item.text())).size).toBe(25)
    expect(api.getTimeValues().getHours()).toBe(0)
    expect(api.getSupport2400()).toBe(true)
    wrapper.unmount()
  })

  it('parses and formats localized digits and day periods using the selected locale', async () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: '١:٣٠ م', valueFormat: 'h:mm a', displayFormat: 'h:mm a', localeId: 'ar-EG' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi

    expect(api.getTimeValues().getHours()).toBe(13)
    expect(api.getTimeValues().getMinutes()).toBe(30)
    await wrapper.findAll('.sapMTPColumn')[1]!.trigger('focusin')
    await wrapper.findAll('.sapMTimePickerSlider')[1]!.findAll('.sapMTimePickerItem').find(item => item.text() === '45')!.trigger('click')
    await wrapper.findAll('.sapMTPColumn')[1]!.trigger('focusout')

    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['١:٤٥ م'])
    wrapper.unmount()
  })

  it('uses the new numbering system when the locale changes on a mounted control', async () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: '١٣:٣٠', valueFormat: 'HH:mm', displayFormat: 'HH:mm', localeId: 'ar_EG' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    expect(api.getTimeValues().getHours()).toBe(13)

    api.setLocaleId('fa_IR')
    api.setValue('۰۷:۰۵')
    expect(api.getTimeValues().getHours()).toBe(7)
    expect(api.getTimeValues().getMinutes()).toBe(5)
    await wrapper.get('.sapMTPColumn').trigger('focusin')
    await wrapper.get('.sapMTPColumn').trigger('keydown', { key: 'ArrowDown' })
    await wrapper.get('.sapMTPColumn').trigger('focusout')
    expect(api.getValue()).toBe('۰۸:۰۵')
    wrapper.unmount()
  })

  it('handles one-based 24-hour and zero-based 12-hour DateFormat tokens', async () => {
    const oneBased = mount(Ui5TimePickerSliders, {
      props: { value: '24:15', valueFormat: 'k:mm', displayFormat: 'k:mm' },
    })
    const oneBasedApi = oneBased.vm as unknown as Ui5TimePickerSlidersPublicApi
    const oneBasedHours = oneBased.findAll('.sapMTimePickerSlider')[0]!
    expect(new Set(oneBasedHours.findAll('.sapMTimePickerItem').map(item => item.text())).size).toBe(24)
    expect(oneBasedHours.find('.sapMTimePickerItemSelected').text()).toBe('24')
    expect(oneBasedApi.getTimeValues().getHours()).toBe(0)
    await oneBased.findAll('.sapMTPColumn')[1]!.trigger('focusin')
    await oneBased.findAll('.sapMTimePickerSlider')[1]!.findAll('.sapMTimePickerItem').find(item => item.text() === '30')!.trigger('click')
    await oneBased.findAll('.sapMTPColumn')[1]!.trigger('focusout')
    expect(oneBased.emitted('update:value')?.at(-1)).toEqual(['24:30'])
    oneBased.unmount()

    const zeroBased = mount(Ui5TimePickerSliders, {
      props: { value: '1:15 PM', valueFormat: 'K:mm a', displayFormat: 'K:mm a', localeId: 'en-US', clockMode: true },
    })
    const zeroBasedApi = zeroBased.vm as unknown as Ui5TimePickerSlidersPublicApi
    const zeroBasedHours = zeroBased.get('[role="spinbutton"][aria-label="Hours"]')
    expect(zeroBasedHours.attributes('aria-valuemin')).toBe('0')
    expect(zeroBasedHours.attributes('aria-valuemax')).toBe('11')
    expect(zeroBasedApi.getTimeValues().getHours()).toBe(13)
    expect(zeroBased.findAll('.sapMTPCItem').filter(item => item.text() === '0')).toHaveLength(1)
    zeroBased.unmount()
  })

  it('accepts OpenUI5 AM/PM punctuation variants when parsing slider values', () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: '9:30 p.m.', valueFormat: 'h:mm a', displayFormat: 'h:mm a', localeId: 'en-US' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    expect(api.getTimeValues().getHours()).toBe(21)
    expect(api.getTimeValues().getMinutes()).toBe(30)
    wrapper.unmount()
  })

  it('parses and reformats flexible day periods with the slider value pattern', async () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: '2:30 in the afternoon', valueFormat: 'h:mm B', displayFormat: 'h:mm B', localeId: 'en-US' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    expect(api.getTimeValues().getHours()).toBe(14)
    await wrapper.findAll('.sapMTPColumn')[1]!.trigger('focusin')
    await wrapper.findAll('.sapMTimePickerSlider')[1]!.findAll('.sapMTimePickerItem').find(item => item.text() === '31')!.trigger('click')
    await wrapper.findAll('.sapMTPColumn')[1]!.trigger('focusout')
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2:31 in the afternoon'])
    wrapper.unmount()
  })

  it('uses pinned Japanese CLDR flexible periods when parsing and formatting slider values', async () => {
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: '2:30 昼', valueFormat: 'h:mm B', displayFormat: 'h:mm B', localeId: 'ja-JP' },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    expect(api.getTimeValues().getHours()).toBe(14)
    await wrapper.findAll('.sapMTPColumn')[1]!.trigger('focusin')
    await wrapper.findAll('.sapMTimePickerSlider')[1]!.findAll('.sapMTimePickerItem').find(item => item.text() === '31')!.trigger('click')
    await wrapper.findAll('.sapMTPColumn')[1]!.trigger('focusout')
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['2:31 昼'])
    wrapper.unmount()
  })

  it('places the hour-cycle end value at twelve o’clock on each clock face', async () => {
    const twentyFourHour = mount(Ui5TimePickerSliders, {
      props: { value: '09:30', valueFormat: 'HH:mm', displayFormat: 'HH:mm', clockMode: true },
    })
    expect(twentyFourHour.get('.sapMTPCItem.sapMTPCDeg360:not(.sapMTPCSelectedItem) .sapMTPCNumber').text()).toBe('0')
    await twentyFourHour.get('[role="spinbutton"][aria-label="Minutes"]').trigger('click')
    expect(twentyFourHour.get('.sapMTPCItem.sapMTPCDeg360:not(.sapMTPCSelectedItem) .sapMTPCNumber').text()).toBe('0')
    twentyFourHour.unmount()

    const oneBased = mount(Ui5TimePickerSliders, {
      props: { value: '24:15', valueFormat: 'k:mm', displayFormat: 'k:mm', clockMode: true },
    })
    expect(oneBased.get('.sapMTPCItem.sapMTPCDeg360:not(.sapMTPCSelectedItem) .sapMTPCNumber').text()).toBe('24')
    oneBased.unmount()
  })

  it.each(['de-DE', 'ar-EG'])('parses flexible day-period slider values for %s', (localeId) => {
    const date = new Date(2000, 0, 1, 14, 30)
    const parts = new Intl.DateTimeFormat(localeId, { hour: 'numeric', minute: 'numeric', hourCycle: 'h12', dayPeriod: 'long' }).formatToParts(date)
    const input = `${parts.find(part => part.type === 'hour')?.value}:${parts.find(part => part.type === 'minute')?.value} ${parts.find(part => part.type === 'dayPeriod')?.value}`
    const wrapper = mount(Ui5TimePickerSliders, {
      props: { value: input, valueFormat: 'h:mm BBBB', displayFormat: 'h:mm BBBB', localeId },
    })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    expect(api.getTimeValues().getHours()).toBe(14)
    expect(api.getTimeValues().getMinutes()).toBe(30)
    wrapper.unmount()
  })
  it('exposes the SAP list labels and announces the selected value', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { props: { id: 'a11y', localeId: 'en-US', labelText: 'Appointment', value: '09:30 AM', displayFormat: 'hh:mm a' } })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-label')).toBe('Appointment Time Picker')
    const hours = wrapper.get('.sapMTPColumn')
    expect(hours.attributes()).toMatchObject({ 'role': 'list', 'tabindex': '0', 'aria-labelledby': 'a11y-hours-label', 'aria-describedby': 'a11y-hours-valDescription' })
    expect(hours.get('[aria-live="assertive"]').text()).toBe('9')
    expect(hours.get('.sapMTimePickerSlider').attributes('role')).toBe('listitem')
    wrapper.unmount()
  })

  it('moves focus across columns, wraps, and commits when leaving a slider', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { attachTo: document.body, props: { value: '09:30 AM', displayFormat: 'hh:mm a', localeId: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    api.openFirstSlider()
    await wrapper.vm.$nextTick()
    const columns = wrapper.findAll('.sapMTPColumn')
    expect(document.activeElement).toBe(columns[0]!.element)
    await columns[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(columns[1]!.element)
    await columns[1]!.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(columns[2]!.element)
    await columns[2]!.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(columns[0]!.element)
    await columns[0]!.trigger('keydown', { key: 'PageDown' })
    expect(api.getTimeValues().getHours()).toBe(0)
    expect(api.getValue()).toBe('09:30 AM')
    api.collapseAll()
    expect(api.getValue()).toBe('12:30 AM')
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMTPSliderExpanded')).toHaveLength(0)
    wrapper.unmount()
  })

  it('zeros and disables minutes/seconds at 24:00 and restores them on leaving 24', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { props: { value: '23:35:15', displayFormat: 'HH:mm:ss', support2400: true } })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    const hours = wrapper.get('.sapMTPColumn')
    await hours.trigger('focusin')
    await hours.trigger('keydown', { key: 'ArrowDown' })
    expect(api.getTimeValues().getMinutes()).toBe(0)
    expect(api.getTimeValues().getSeconds()).toBe(0)
    expect(wrapper.findAll('.sapMTPDisabled')).toHaveLength(2)
    expect(wrapper.findAll('.sapMTPDisabled').every(column => column.attributes('tabindex') === '-1')).toBe(true)
    await wrapper.findAll('.sapMTPColumn')[1]!.trigger('keydown', { key: 'ArrowDown' })
    expect(api.getTimeValues().getMinutes()).toBe(0)
    await hours.trigger('keydown', { key: 'ArrowUp' })
    expect(api.getTimeValues().getMinutes()).toBe(35)
    expect(api.getTimeValues().getSeconds()).toBe(15)
    expect(wrapper.findAll('.sapMTPDisabled')).toHaveLength(0)
    wrapper.unmount()
  })

  it('selects twelve as noon in PM and midnight in AM', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { props: { value: '11:30 PM', displayFormat: 'hh:mm a', localeId: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    await wrapper.get('.sapMTPColumn').trigger('focusin')
    await wrapper.get('.sapMTPColumn').trigger('keydown', { key: 'ArrowDown' })
    expect(api.getTimeValues().getHours()).toBe(12)
    wrapper.unmount()
  })
  it('opens a collapsed value by click and accepts multi-digit keyboard entry', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { props: { value: '09:30', displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    await wrapper.get('.sapMTimePickerItemSelected').trigger('click')
    expect(wrapper.findAll('.sapMTPSliderExpanded')).toHaveLength(1)
    const hours = wrapper.get('.sapMTPColumn')
    await hours.trigger('keydown', { key: '1' })
    expect(api.getTimeValues().getHours()).toBe(9)
    await hours.trigger('keydown', { key: '2' })
    expect(api.getTimeValues().getHours()).toBe(12)
    wrapper.unmount()
  })

  it('preserves off-step minutes and seconds and uses a bounded wheel for two values', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { props: { value: '09:17:13', displayFormat: 'HH:mm:ss', minutesStep: 30, secondsStep: 15 } })
    expect(wrapper.findAll('.sapMTimePickerItemSelected').map(item => item.text())).toEqual(['09', '17', '13'])
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    api.setValue('09:30:15')
    await wrapper.vm.$nextTick()
    const minutes = wrapper.findAll('.sapMTPColumn')[1]!
    expect(minutes.classes()).toContain('sapMTimePickerSliderShort')
    expect(minutes.findAll('.sapMTimePickerItem')).toHaveLength(2)
    await minutes.trigger('focusin')
    await minutes.trigger('keydown', { key: 'ArrowDown' })
    expect(api.getTimeValues().getMinutes()).toBe(30)
    wrapper.unmount()
  })
  it('routes wheel events over the container to the open slider', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { props: { value: '09:30', displayFormat: 'HH:mm' } })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    await wrapper.get('.sapMTPColumn').trigger('focusin')
    await wrapper.trigger('wheel', { deltaY: 120 })
    expect(api.getTimeValues().getHours()).toBe(10)
    wrapper.unmount()
  })

  it('uses stable AM/PM keys for keyboard entry with localized period text', async () => {
    const wrapper = mount(Ui5TimePickerSliders, { props: { value: '1:30 AM', valueFormat: 'h:mm a', displayFormat: 'h:mm a', localeId: 'ja-JP' } })
    const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
    api.setValue('1:30 午前')
    const period = wrapper.findAll('.sapMTPColumn')[2]!
    await period.trigger('focusin')
    await period.trigger('keydown', { key: 'p' })
    expect(api.getTimeValues().getHours()).toBe(13)
    wrapper.unmount()
  })

  it('renders RTL columns in the same logical order as SAP', () => {
    document.documentElement.dir = 'rtl'
    const wrapper = mount(Ui5TimePickerSliders, { props: { localeId: 'en-US', displayFormat: 'hh:mm a' } })
    expect(wrapper.findAll('.sapMTimePickerLabel').map(label => label.text())).toEqual(['AM/PM', 'Minutes', 'Hours'])
    wrapper.unmount()
    document.documentElement.removeAttribute('dir')
  })
  it('snaps a dragged wheel and ignores the click generated by the drag', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5TimePickerSliders, { props: { value: '09:30', displayFormat: 'HH:mm' } })
    try {
      const api = wrapper.vm as unknown as Ui5TimePickerSlidersPublicApi
      await wrapper.get('.sapMTPColumn').trigger('focusin')
      await vi.advanceTimersByTimeAsync(200)
      const wheel = wrapper.get('.sapMTimePickerSlider')
      wheel.element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientY: 100 }))
      wheel.element.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientY: 52 }))
      wheel.element.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }))
      await wrapper.get('.sapMTimePickerItemSelected').trigger('click')
      await vi.advanceTimersByTimeAsync(120)
      expect(api.getTimeValues().getHours()).toBe(10)
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })
})
