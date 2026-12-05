import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5TimePickerClocks from '../../packages/ui5-vue/src/Ui5TimePickerClocks.vue'
import Ui5TimePickerInputs from '../../packages/ui5-vue/src/Ui5TimePickerInputs.vue'
import { ui5FormatTimeByPattern, ui5FormatTimePickerViewValue, ui5ParseTimeByPattern, ui5ParseTimePickerViewValue, ui5TimePickerClockDegrees, ui5TimePickerClockHour12At, ui5TimePickerClockItems, ui5TimePickerClockItems12, ui5TimePickerClockValueAt, ui5TimePickerDayPeriods, ui5TimePickerFormatFlags, ui5TimePickerFrom12Hour, ui5TimePickerTo12Hour } from '../../packages/ui5-vue/src/ui5TimePickerViews'

describe('time picker view helpers', () => {
  it('parses and formats HH:mm[:ss]', () => {
    expect(ui5ParseTimePickerViewValue('14:30:15')).toEqual({ hour: 14, minute: 30, second: 15 })
    expect(ui5ParseTimePickerViewValue('9:05')).toEqual({ hour: 9, minute: 5, second: 0 })
    expect(ui5ParseTimePickerViewValue('nope')).toEqual({ hour: 0, minute: 0, second: 0 })
    expect(ui5FormatTimePickerViewValue({ hour: 9, minute: 5, second: 7 }, true)).toBe('09:05:07')
    expect(ui5FormatTimePickerViewValue({ hour: 9, minute: 5, second: 7 }, false)).toBe('09:05')
  })

  it('lays out the dials like SAPUI5 1.153', () => {
    const hours = ui5TimePickerClockItems('hour')
    expect(hours).toHaveLength(24)
    expect(hours[0]).toEqual({ degrees: 15, label: null })
    expect(hours[1]).toEqual({ degrees: 30, label: '2' })
    expect(hours.at(-1)).toEqual({ degrees: 360, label: '0' })
    const minutes = ui5TimePickerClockItems('minute')
    expect(minutes).toHaveLength(60)
    expect(minutes[4]).toEqual({ degrees: 30, label: '5' })
    expect(ui5TimePickerClockDegrees('hour', 14)).toBe(210)
    expect(ui5TimePickerClockDegrees('minute', 0)).toBe(360)
    expect(ui5TimePickerClockValueAt('hour', 210)).toBe(14)
    expect(ui5TimePickerClockValueAt('minute', 91)).toBe(15)
    expect(ui5TimePickerClockValueAt('minute', -4)).toBe(59)
  })
})

describe('sap.m.TimePickerInputs', () => {
  it('renders labelled inputs for hours, minutes and seconds and emits the new value', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { props: { id: 'i', value: '14:30:15' } })
    expect(wrapper.get('.sapMTPInputsContainer').attributes('aria-roledescription')).toBe('Time Selector')
    expect(wrapper.findAll('label bdi').map(label => label.text())).toEqual(['Hours', 'Min', 'Sec'])
    expect(wrapper.findAll('input').map(input => input.element.value)).toEqual(['14', '30', '15'])
    await wrapper.findAll('input')[1]!.setValue('45')
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['14:45:15'])
    await wrapper.findAll('input')[0]!.setValue('99')
    expect(wrapper.emitted('update:value')?.[1]).toEqual(['23:45:15'])
  })

  it('omits the seconds field without showSeconds', () => {
    const wrapper = mount(Ui5TimePickerInputs, { props: { value: '09:05', showSeconds: false } })
    expect(wrapper.findAll('input')).toHaveLength(2)
  })
})

describe('sap.m.TimePickerClocks', () => {
  it('renders the spinbuttons and the hours dial with the selected hour', () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'c', value: '14:30:15' } })
    const buttons = wrapper.findAll('[role="spinbutton"]')
    expect(buttons.map(button => button.attributes('aria-valuetext'))).toEqual(['14 Hours', '30 Minutes', '15 Seconds'])
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('Clock Dial')
    expect(wrapper.findAll('.sapMTPClock')).toHaveLength(3)
    expect(wrapper.findAll('.sapMTPCFadeIn')).toHaveLength(1)
    expect(wrapper.get('.sapMTPCSelectedItem').classes()).toContain('sapMTPCDeg210')
    expect(wrapper.get('.sapMTPCSelected').text()).toBe('14')
  })

  it('switches the dial with the buttons and changes the value with the arrow keys', async () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'c', value: '14:30:15' } })
    await wrapper.findAll('[role="spinbutton"]')[1]!.trigger('click')
    await nextTick()
    expect(wrapper.findAll('.sapMTPClock')[1]!.classes()).toContain('sapMTPCFadeIn')
    await wrapper.findAll('[role="spinbutton"]')[1]!.trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['14:31:15'])
  })
})

describe('12-hour face', () => {
  it('converts between the 24-hour value and the 12-hour face', () => {
    expect(ui5TimePickerTo12Hour(0)).toEqual({ hour: 12, pm: false })
    expect(ui5TimePickerTo12Hour(12)).toEqual({ hour: 12, pm: true })
    expect(ui5TimePickerTo12Hour(14)).toEqual({ hour: 2, pm: true })
    expect(ui5TimePickerFrom12Hour(12, false)).toBe(0)
    expect(ui5TimePickerFrom12Hour(12, true)).toBe(12)
    expect(ui5TimePickerFrom12Hour(2, true)).toBe(14)
  })

  it('lays out the 12-hour dial every 6 degrees with labels every 30', () => {
    const items = ui5TimePickerClockItems12()
    expect(items).toHaveLength(60)
    expect(items[4]).toEqual({ degrees: 30, label: '1' })
    expect(items.at(-1)).toEqual({ degrees: 360, label: '12' })
    expect(ui5TimePickerClockHour12At(60)).toBe(2)
    expect(ui5TimePickerClockHour12At(0)).toBe(12)
    expect(ui5TimePickerClockHour12At(-20)).toBe(11)
  })

  it('inputs show hours 1 to 12 with the AM / PM switch and keep the 24-hour value', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { props: { value: '14:30:15', hours12: true } })
    expect(wrapper.findAll('input').map(input => input.element.value)).toEqual(['02', '30', '15'])
    expect(wrapper.get('.sapMSegB').attributes('title')).toBe('Hour Range')
    expect(wrapper.findAll('.sapMSegBBtn').map(button => button.text())).toEqual(['AM', 'PM'])
    expect(wrapper.get('.sapMSegBBtnSel').text()).toBe('PM')
    await wrapper.findAll('.sapMSegBBtn')[0]!.trigger('click')
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['02:30:15'])
    await wrapper.findAll('input')[0]!.setValue('12')
    expect(wrapper.emitted('update:value')?.[1]).toEqual(['00:30:15'])
  })

  it('input arrow keys step and stop at the bounds like TimePickerInputs#_keyboardUpdateInput', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { props: { value: '23:59:00', hours12: true } })
    await wrapper.findAll('input')[1]!.trigger('focus')
    await wrapper.findAll('input')[1]!.trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['23:59:00'])
    await wrapper.findAll('input')[0]!.trigger('focus')
    await wrapper.findAll('input')[0]!.trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:value')?.[1]).toEqual(['12:59:00'])
  })

  it('clocks show the 12-hour dial, the period switch and the 12-hour spinbutton', async () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'c', value: '14:30:15', hours12: true } })
    const hours = wrapper.get('[role="spinbutton"]')
    expect(hours.attributes()).toMatchObject({ 'aria-valuemin': '1', 'aria-valuemax': '12', 'aria-valuenow': '2' })
    expect(wrapper.get('.sapMTPCSelectedItem').classes()).toContain('sapMTPCDeg60')
    expect(wrapper.findAll('.sapMTPClock')[0]!.findAll('.sapMTPCItem').length).toBe(61)
    expect(wrapper.get('.sapMTPCButtons .sapMSegBBtnSel').text()).toBe('PM')
    await wrapper.findAll('.sapMTPCButtons .sapMSegBBtn')[0]!.trigger('click')
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['02:30:15'])
  })

  it('the dial follows the pointer while dragging', async () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'c', value: '14:30:15' } })
    const cover = wrapper.get('.sapMTPClockCover')
    cover.element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}) })
    await cover.trigger('mousedown', { clientX: 100, clientY: 50 })
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['06:30:15'])
    await cover.trigger('mousemove', { clientX: 50, clientY: 100, buttons: 1 })
    expect(wrapper.emitted('update:value')?.[1]).toEqual(['12:30:15'])
    await cover.trigger('mouseup')
    await cover.trigger('mousemove', { clientX: 0, clientY: 50, buttons: 1 })
    expect(wrapper.emitted('update:value')).toHaveLength(2)
  })
})

describe('format patterns and auto-advance', () => {
  it('derives the 12-hour face and the seconds from a display format', () => {
    expect(ui5TimePickerFormatFlags('HH:mm:ss')).toEqual({ hours12: false, showSeconds: true })
    expect(ui5TimePickerFormatFlags('hh:mm a')).toEqual({ hours12: true, showSeconds: false })
    expect(ui5TimePickerFormatFlags('h:mm:ss a')).toEqual({ hours12: true, showSeconds: true })
    expect(ui5TimePickerFormatFlags('H \'o\'\'clock\' mm')).toEqual({ hours12: false, showSeconds: false })
    expect(ui5TimePickerFormatFlags(undefined)).toEqual({ hours12: false, showSeconds: true })
  })

  it('the views follow displayFormat unless the flags are given', () => {
    const inputs = mount(Ui5TimePickerInputs, { props: { value: '14:30:15', displayFormat: 'hh:mm a' } })
    expect(inputs.findAll('input')).toHaveLength(2)
    expect(inputs.findAll('input')[0]!.element.value).toBe('02')
    expect(inputs.find('.sapMSegB').exists()).toBe(true)
    const clocks = mount(Ui5TimePickerClocks, { props: { value: '14:30:15', displayFormat: 'HH:mm' } })
    expect(clocks.findAll('[role="spinbutton"]')).toHaveLength(2)
    expect(clocks.find('.sapMSegB').exists()).toBe(false)
    const forced = mount(Ui5TimePickerClocks, { props: { value: '14:30:15', displayFormat: 'HH:mm', showSeconds: true } })
    expect(forced.findAll('[role="spinbutton"]')).toHaveLength(3)
  })

  it('moves the focus to the next input after two digits', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { attachTo: document.body, props: { value: '00:00:00' } })
    const inputs = wrapper.findAll('input')
    inputs[0]!.element.focus()
    await inputs[0]!.setValue('1')
    expect(document.activeElement).toBe(inputs[0]!.element)
    await inputs[0]!.setValue('12')
    expect(document.activeElement).toBe(inputs[1]!.element)
    wrapper.unmount()
  })
})

describe('sap.m.TimePickerInputs 1.153 keyboard and structure', () => {
  it('renders the -inputH/M/S, -labelH/M/S, -textH/M/S ids and the hidden Now placeholder', () => {
    const wrapper = mount(Ui5TimePickerInputs, { props: { id: 'tpi', value: '09:05:07', displayFormat: 'HH:mm:ss' } })
    expect(wrapper.get('#tpi-inputH').classes()).toEqual(expect.arrayContaining(['sapMInputBase', 'sapMInput']))
    expect(wrapper.get('#tpi-labelM').attributes('for')).toBe('tpi-inputM-inner')
    expect(wrapper.get('#tpi-inputS-inner').attributes('aria-labelledby')).toBe('tpi-labelS tpi-textS')
    expect(wrapper.get('#tpi-labelH-bdi').text()).toBe('Hours')
    expect(wrapper.find('#sap-ui-invisible-tpi-now').exists()).toBe(true)
    expect(wrapper.find('.sapMTPSecondRow .sapUiHiddenPlaceholder').exists()).toBe(true)
    expect(wrapper.find('.sapMTPNumericActionRow').exists()).toBe(false)
  })

  it('fills the inputs through the digit buffer, moves on after two digits and with ":"', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { attachTo: document.body, props: { id: 'kb', value: '00:00:00', displayFormat: 'HH:mm:ss' } })
    const [hours, minutes, seconds] = wrapper.findAll('input').map(input => input.element)
    hours!.focus()
    hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true }))
    hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '7', bubbles: true, cancelable: true }))
    await nextTick()
    expect(hours!.value).toBe('17')
    expect(document.activeElement).toBe(minutes)
    minutes!.dispatchEvent(new KeyboardEvent('keydown', { key: '7', bubbles: true, cancelable: true }))
    await nextTick()
    expect(minutes!.value).toBe('07')
    expect(document.activeElement).toBe(seconds)
    seconds!.dispatchEvent(new KeyboardEvent('keydown', { key: ':', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(hours)
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['17:07:00'])
    wrapper.unmount()
  })

  it('disables minutes and seconds at 24 with support2400 and restores them', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { attachTo: document.body, props: { value: '10:20:30', displayFormat: 'HH:mm:ss', support2400: true } })
    const [hours, minutes] = wrapper.findAll('input').map(input => input.element)
    hours!.focus()
    hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true, cancelable: true }))
    hours!.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true, cancelable: true }))
    await nextTick()
    expect(minutes!.disabled).toBe(true)
    expect(minutes!.value).toBe('00')
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['24:00:00'])
    hours!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    await nextTick()
    expect(minutes!.disabled).toBe(false)
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['23:20:30'])
    wrapper.unmount()
  })

  it('emits ok on Enter, sets the period with A / P and renders the inline OK / Cancel row', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { attachTo: document.body, props: { value: '09:30:00', displayFormat: 'hh:mm a', inlineActions: true } })
    const hours = wrapper.findAll('input')[0]!
    await hours.trigger('focus')
    await hours.trigger('keydown', { key: 'p' })
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['21:30'])
    await hours.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('ok')).toHaveLength(1)
    expect(wrapper.get('.sapMTPInputsContainer').classes()).toContain('sapMTPHasInlineActions')
    const [ok, cancel] = wrapper.findAll('.sapMTPNumericActionRow button')
    expect(ok!.text()).toBe('OK')
    await cancel!.trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('timePicker views locale day periods', () => {
  it('takes the AM/PM texts from the locale like LocaleData#getDayPeriods', () => {
    expect(ui5TimePickerDayPeriods('en')).toEqual(['AM', 'PM'])
    const zh = ui5TimePickerDayPeriods('zh')
    expect(zh[0]).not.toBe('AM')
    expect(zh[0]).not.toBe(zh[1])
    expect(ui5TimePickerDayPeriods('not a locale!')).toEqual(['AM', 'PM'])
  })
})

describe('timePicker views valueFormat', () => {
  it('formats and parses CLDR time patterns', () => {
    const time = { hour: 14, minute: 5, second: 9 }
    expect(ui5FormatTimeByPattern(time, 'hh:mm:ss a')).toBe('02:05:09 PM')
    expect(ui5FormatTimeByPattern(time, 'H.mm')).toBe('14.05')
    expect(ui5FormatTimeByPattern({ hour: 0, minute: 0, second: 0 }, 'kk:mm')).toBe('24:00')
    expect(ui5FormatTimeByPattern(time, '\'at\' h:mm a')).toBe('at 2:05 PM')
    expect(ui5ParseTimeByPattern('02:05:09 PM', 'hh:mm:ss a')).toEqual(time)
    expect(ui5ParseTimeByPattern('12:30 AM', 'h:mm a')).toEqual({ hour: 0, minute: 30, second: 0 })
    expect(ui5ParseTimeByPattern('14.05', 'H.mm')).toEqual({ hour: 14, minute: 5, second: 0 })
    expect(ui5ParseTimeByPattern('25.00', 'H.mm')).toBeNull()
    expect(ui5ParseTimeByPattern('nonsense', 'HH:mm')).toBeNull()
  })

  it('reads and writes value with valueFormat in the input view', async () => {
    const wrapper = mount(Ui5TimePickerInputs, { props: { id: 'vf', value: '02:05 PM', valueFormat: 'hh:mm a', displayFormat: 'hh:mm a' } })
    const hours = wrapper.get('#vf-inputH-inner')
    expect((hours.element as HTMLInputElement).value).toBe('02')
    await hours.setValue('03')
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['03:05 PM'])
  })
})

describe('timePicker clocks selected item', () => {
  it('renders the selected number with the SAPUI5 1.153 ids (marker only, no hand line)', () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'tpc', value: '14:25:00' } })
    expect(wrapper.get('#tpc-clockH-selected').text()).toBe('14')
    expect(wrapper.find('#tpc-clockH .sapMTPCSelectedItem .sapMTPCMarker').exists()).toBe(true)
  })
})

describe('timePicker clocks period switch width', () => {
  it('sets the widest rendered button width times two plus 1px, like SegmentedButton#_updateWidth', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { width: this.tagName === 'LI' ? (this.style.width === '' ? 43.0390625 : 40) : 0 } as DOMRect
    })
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'pw', value: '14:25:00', hours12: true } })
    await nextTick()
    await nextTick()
    expect(wrapper.get('ul.sapMSegB').attributes('style')).toContain('width: 87.0781px')
    spy.mockRestore()
  })
})

describe('timePicker clocks fade animation', () => {
  it('marks the first clock with sapMTPCSkipAnimation until another clock is chosen', async () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'fa', value: '14:25:00', skipAnimation: true } })
    expect(wrapper.get('#fa-clockH').classes()).toEqual(expect.arrayContaining(['sapMTPClock', 'sapMTPCSkipAnimation', 'sapMTPCFadeIn']))
    expect(wrapper.get('#fa-clockM').classes()).toEqual(['sapMTPClock'])
    expect(wrapper.get('#fa-clockM').attributes('style')).toBeUndefined()
    await wrapper.get('#fa-btnM').trigger('click')
    expect(wrapper.get('#fa-clockM').classes()).toEqual(['sapMTPClock', 'sapMTPCFadeIn'])
    expect(wrapper.get('#fa-clockH').classes()).toEqual(['sapMTPClock'])
  })
})

describe('timePicker clocks steps, 24:00 and the now button (TimePickerClocks)', () => {
  it('moves minutes in steps and snaps off-step values like TimePickerClock#modifyValue', async () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'st', value: '10:07:00', minutesStep: 15 } })
    await wrapper.get('#st-btnM').trigger('click')
    await wrapper.get('#st-btnM').trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['10:15:00'])
    await wrapper.setProps({ value: '10:00:00' })
    await wrapper.get('#st-btnM').trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['10:45:00'])
  })

  it('offers 24 at the top of the hour dial with support2400 and zeroes minutes and seconds', async () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'tf', value: '23:30:10', support2400: true } })
    expect(wrapper.get('#tf-clockH').text()).toContain('24')
    await wrapper.get('#tf-btnH').trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['24:00:00'])
    await wrapper.setProps({ value: '24:00:00' })
    expect(wrapper.get('#tf-btnH bdi').text()).toBe('24')
  })

  it('renders the -now button only with showCurrentTimeButton and sets the current time', async () => {
    expect(mount(Ui5TimePickerClocks, { props: { id: 'nn' } }).find('#nn-now').exists()).toBe(false)
    // A future date: Vue ignores DOM events stamped before the handler was attached.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2099, 0, 1, 9, 41, 37))
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'nw', value: '00:00:00', showCurrentTimeButton: true, minutesStep: 5 } })
    expect(wrapper.get('#nw-now').classes()).toContain('sapMTPNow')
    await wrapper.get('#nw-now').trigger('click')
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['09:40:37'])
    vi.useRealTimers()
  })
})

describe('timePicker clocks fade-out phase (TimePickerClocks#_switchClock)', () => {
  it('fades the current clock out and switches when its number transition ends', async () => {
    const original = window.getComputedStyle
    const spy = vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
      const style = original(element)
      return element.classList.contains('sapMTPCNumber') ? ({ ...style, transitionDuration: '0.2s' } as CSSStyleDeclaration) : style
    })
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'fo', value: '10:20:30' }, attachTo: document.body })
    await wrapper.get('#fo-btnM').trigger('click')
    expect(wrapper.get('#fo-clockH').classes()).toEqual(expect.arrayContaining(['sapMTPCFadeIn', 'sapMTPCFadeOut']))
    expect(wrapper.get('#fo-clockM').classes()).not.toContain('sapMTPCFadeIn')
    wrapper.get('#fo-clockH .sapMTPCItems .sapMTPCNumber').element.dispatchEvent(new Event('transitionend'))
    await nextTick()
    expect(wrapper.get('#fo-clockH').classes()).toEqual(['sapMTPClock'])
    expect(wrapper.get('#fo-clockM').classes()).toContain('sapMTPCFadeIn')
    spy.mockRestore()
    wrapper.unmount()
  })
})

describe('timePicker clocks container keyboard (TimePickerClocks#onkeydown)', () => {
  it('handles Page Up/Down with Shift/Ctrl, A/P, ":" and direct digit entry', async () => {
    const wrapper = mount(Ui5TimePickerClocks, { props: { id: 'kb', value: '10:20:30', displayFormat: 'hh:mm:ss a' } })
    const press = (key: string, init: KeyboardEventInit = {}) => wrapper.get('#kb').trigger('keydown', { key, ...init })
    const last = () => wrapper.emitted('update:value')?.at(-1)?.[0]
    await press('PageUp')
    expect(last()).toBe('11:20:30')
    await press('PageDown', { shiftKey: true })
    expect(last()).toBe('10:19:30')
    expect(wrapper.get('#kb-btnM-inner').classes()).toContain('sapMToggleBtnPressed')
    await press('PageUp', { ctrlKey: true })
    expect(last()).toBe('10:20:31')
    await press('p')
    expect(last()).toBe('22:20:30')
    await wrapper.setProps({ value: '10:20:30' })
    await wrapper.get('#kb-btnH').trigger('click')
    await press('0')
    await press('9')
    expect(last()).toBe('09:20:30')
    // Two digits moved on to the minutes clock; ":" moves on to the seconds clock.
    expect(wrapper.get('#kb-btnM-inner').classes()).toContain('sapMToggleBtnPressed')
    await press(':')
    expect(wrapper.get('#kb-btnS-inner').classes()).toContain('sapMToggleBtnPressed')
    expect(wrapper.get('#kb-format').classes()).toContain('sapMSegB')
  })
})
