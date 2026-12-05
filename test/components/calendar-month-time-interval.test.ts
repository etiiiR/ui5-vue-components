import { mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { ui5CalendarIntervalMonths, ui5CalendarIntervalTimes, ui5CalendarMonthKey, ui5CalendarShiftMonthInterval, ui5CalendarShiftTimeInterval, ui5CalendarTimeKey } from '../../packages/ui5-vue/src/ui5CalendarDateInterval'
import Ui5CalendarMonthInterval from '../../packages/ui5-vue/src/Ui5CalendarMonthInterval.vue'
import Ui5CalendarTimeInterval from '../../packages/ui5-vue/src/Ui5CalendarTimeInterval.vue'

describe('month / time interval helpers', () => {
  it('builds months and time slots and shifts by the covered span', () => {
    expect(ui5CalendarIntervalMonths(new Date(2026, 10, 25), 3).map(ui5CalendarMonthKey)).toEqual(['20261101', '20261201', '20270101'])
    expect(ui5CalendarShiftMonthInterval(new Date(2026, 10, 1), 6, 1)).toEqual(new Date(2027, 4, 1))
    expect(ui5CalendarIntervalTimes(new Date(2026, 10, 25, 23, 0), 3, 60).map(ui5CalendarTimeKey)).toEqual(['202611252300', '202611260000', '202611260100'])
    expect(ui5CalendarShiftTimeInterval(new Date(2026, 10, 25, 9, 0), 6, 60, 1)).toEqual(new Date(2026, 10, 25, 15, 0))
    expect(ui5CalendarShiftTimeInterval(new Date(2026, 10, 25, 9, 0), 6, 60, -1)).toEqual(new Date(2026, 10, 25, 3, 0))
  })
})

describe('sap.ui.unified.CalendarMonthInterval', () => {
  it('renders the year range and the months', async () => {
    // Today outside the shown months: the current month's label gets a "Current Month" prefix.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2025, 0, 15))
    onTestFinished(() => {
      vi.useRealTimers()
    })
    const wrapper = mount(Ui5CalendarMonthInterval, { props: { id: 'm', startDate: new Date(2026, 10, 25), months: 6, locale: 'en-US' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapUiCal', 'sapUiCalInt', 'sapUiCalMonthInt']))
    expect(wrapper.get('.sapUiCalHeadB2').text()).toBe('2026 – 2027')
    const items = wrapper.findAll('.sapUiCalItem')
    expect(items.map(item => item.text())).toEqual(['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'])
    expect(items[1]!.attributes()).toMatchObject({ 'data-sap-month': '20261201', 'aria-label': 'December 2026' })
    await items[1]!.trigger('click')
    expect(wrapper.emitted('select')).toHaveLength(1)
    await wrapper.get('.sapUiCalHeadNext').trigger('click')
    expect(wrapper.get('.sapUiCalItem').attributes('data-sap-month')).toBe('20270501')
  })
})

describe('sap.ui.unified.CalendarTimeInterval', () => {
  it('renders the date head and the hourly slots with AM/PM at the period changes', async () => {
    const wrapper = mount(Ui5CalendarTimeInterval, { props: { id: 't', startDate: new Date(2026, 10, 25, 9, 0), items: 6, intervalMinutes: 60, locale: 'en-US' } })
    expect(wrapper.classes()).toContain('sapUiCalTimeInt')
    expect(wrapper.findAll('.sapUiCalHeadB').map(button => button.text())).toEqual(['25', 'November', '2026'])
    const items = wrapper.findAll('.sapUiCalItem')
    expect(items.map(item => item.get('.sapUiCalItemText').text())).toEqual(['9AM', '10', '11', '12PM', '1', '2'])
    expect(items[1]!.attributes('aria-label')).toBe('November 25, 2026, 10:00 AM')
    await wrapper.get('.sapUiCalHeadNext').trigger('click')
    expect(wrapper.get('.sapUiCalItem').attributes('data-sap-time')).toBe('202611251500')
  })
})

describe('sap.ui.unified.CalendarMonthInterval minDate / maxDate', () => {
  it('disables months outside the range and the header arrows at its edges', async () => {
    const wrapper = mount(Ui5CalendarMonthInterval, { props: { id: 'mm', startDate: new Date(2026, 0, 1), months: 6, minDate: new Date(2026, 1, 15), maxDate: new Date(2026, 4, 2) } })
    const items = wrapper.findAll('.sapUiCalItem')
    expect(items.map(item => item.classes().includes('sapUiCalItemDsbl'))).toEqual([true, false, false, false, false, true])
    expect(items[0]!.attributes('aria-disabled')).toBe('true')
    expect(wrapper.get('.sapUiCalHeadPrev').attributes('disabled')).toBeDefined()
    expect(wrapper.get('.sapUiCalHeadNext').classes()).toContain('sapUiCalDsbl')
    await items[0]!.trigger('click')
    expect(wrapper.emitted('select')).toBeUndefined()
    await items[1]!.trigger('click')
    expect(wrapper.emitted('select')).toHaveLength(1)
    await wrapper.get('.sapUiCalHeadNext').trigger('click')
    expect(wrapper.emitted('startDateChange')).toBeUndefined()
  })
})

describe('sap.ui.unified.CalendarTimeInterval minDate / maxDate', () => {
  it('disables hours outside the range and the header arrows at its edges', async () => {
    const wrapper = mount(Ui5CalendarTimeInterval, { props: { id: 'tm', startDate: new Date(2026, 0, 1, 8, 0), items: 4, intervalMinutes: 60, minDate: new Date(2026, 0, 1, 9, 30), maxDate: new Date(2026, 0, 1, 10, 15) } })
    const items = wrapper.findAll('.sapUiCalItem')
    expect(items.map(item => item.classes().includes('sapUiCalItemDsbl'))).toEqual([true, false, false, true])
    expect(wrapper.get('.sapUiCalHeadPrev').attributes('disabled')).toBeDefined()
    expect(wrapper.get('.sapUiCalHeadNext').classes()).toContain('sapUiCalDsbl')
    await items[3]!.trigger('click')
    expect(wrapper.emitted('select')).toBeUndefined()
  })
})

describe('sap.ui.unified.CalendarMonthInterval 1.153 pickers and selection', () => {
  const mountCmi = (props: Record<string, unknown> = {}) => mount(Ui5CalendarMonthInterval, { attachTo: document.body, props: { id: 'cm', startDate: new Date(2026, 0, 1), months: 6, locale: 'en-US', ...props } })

  it('renders special months and an interval selection with the MonthsRow ids and descriptions', () => {
    const w = mountCmi({ intervalSelection: true, specialDates: [{ startDate: new Date(2026, 1, 1), type: 'Type02', tooltip: 'Fair' }], selectedDates: [{ startDate: new Date(2026, 2, 1), endDate: new Date(2026, 3, 30) }] })
    const feb = w.get('#cm--MonthsRow-20260201')
    expect(feb.classes()).toContain('sapUiCalItemType02')
    expect(feb.attributes('title')).toBe('Fair')
    expect(document.getElementById(feb.attributes('aria-describedby')!.split(' ')[1]!)?.textContent).toBe('Type 2')
    expect(w.get('#cm--MonthsRow-20260301').classes()).toEqual(expect.arrayContaining(['sapUiCalItemSel', 'sapUiCalItemSelStart']))
    expect(w.get('#cm--MonthsRow-20260301').attributes('aria-describedby')).toContain('cm--MonthsRow-Start')
    expect(w.get('#cm--MonthsRow-20260401').classes()).toContain('sapUiCalItemSelEnd')
    expect(document.getElementById(w.get('#cm--MonthsRow-20260101').attributes('aria-describedby')!)?.textContent).toBe('To activate, press enter.')
    w.unmount()
  })

  it('opens the year picker of floor(months / 2) years and keeps the focused month', async () => {
    const w = mountCmi()
    await w.get('#cm--Head-B2').trigger('click')
    expect(w.findAll('#cm--YP .sapUiCalItem').map(item => item.attributes('id'))).toEqual(['cm--YP-y20250101', 'cm--YP-y20260101', 'cm--YP-y20270101'])
    await w.get('#cm--YP-y20270101').trigger('click')
    expect(w.get('.sapUiCalItem[data-sap-month]').attributes('data-sap-month')).toBe('20270101')
    expect(w.emitted('startDateChange')).toHaveLength(1)
    w.unmount()
  })

  it('shifts past the row edge and fires cancel on Escape', async () => {
    const w = mountCmi()
    await w.get('#cm--MonthsRow-20260601').trigger('keydown', { key: 'ArrowRight' })
    expect(w.get('.sapUiCalItem[data-sap-month]').attributes('data-sap-month')).toBe('20260201')
    await w.get('#cm--MonthsRow-20260701').trigger('keydown', { key: 'Escape' })
    expect(w.emitted('cancel')).toHaveLength(1)
    w.unmount()
  })
})

describe('sap.ui.unified.CalendarTimeInterval 1.153 pickers and selection', () => {
  const mountCti = (props: Record<string, unknown> = {}) => mount(Ui5CalendarTimeInterval, { attachTo: document.body, props: { id: 'ct', startDate: new Date(2026, 10, 28, 9, 0), items: 6, intervalMinutes: 60, locale: 'en-US', ...props } })

  it('opens the day, month and year pickers sized like setItems / _setDateInDatesRow', async () => {
    const w = mountCti()
    expect(w.get('#ct--Head-B0').attributes('aria-label')).toBe('Date 28')
    await w.get('#ct--Head-B0').trigger('click')
    expect(w.findAll('#ct--DatesRow .sapUiCalItem').map(item => item.attributes('data-sap-day'))).toEqual(['20261122', '20261123', '20261124', '20261125', '20261126', '20261127', '20261128', '20261129', '20261130'])
    await w.get('#ct--DatesRow-20261125').trigger('click')
    expect(w.find('#ct--TimesRow-202611250900').exists()).toBe(true)
    await w.get('#ct--Head-B1').trigger('click')
    expect(w.findAll('#ct--MP .sapUiCalItem').map(item => item.text())).toEqual(['October', 'November', 'December'])
    await w.get('#ct--MP-m9').trigger('click')
    expect(w.get('.sapUiCalItem[data-sap-time]').attributes('data-sap-time')).toBe('202610250900')
    await w.get('#ct--Head-B2').trigger('click')
    expect(w.findAll('#ct--YP .sapUiCalItem').map(item => item.text())).toEqual(['2025', '2026', '2027'])
    w.unmount()
  })

  it('selects a range of slots and shows only the long-date button with pickerPopup', async () => {
    const w = mountCti({ intervalSelection: true })
    await w.get('#ct--TimesRow-202611281000').trigger('click')
    await w.get('#ct--TimesRow-202611281200').trigger('click')
    expect(w.get('#ct--TimesRow-202611281000').classes()).toContain('sapUiCalItemSelStart')
    expect(w.get('#ct--TimesRow-202611281100').classes()).toContain('sapUiCalItemSelBetween')
    expect(w.get('#ct--TimesRow-202611281200').classes()).toContain('sapUiCalItemSelEnd')
    w.unmount()
    const popup = mountCti({ pickerPopup: true })
    expect(popup.find('#ct--Head-B0').exists()).toBe(false)
    expect(popup.find('#ct--Head-B2').exists()).toBe(false)
    expect(popup.get('#ct--Head-B1').text()).toBe('November 28, 2026')
    popup.unmount()
  })
})

it('renders half-hour slots across midnight in the chosen timezone and emits instants', async () => {
  const midnight = new Date('2026-02-10T05:00:00Z')
  const wrapper = mount(Ui5CalendarTimeInterval, {
    props: {
      startDate: new Date('2026-02-10T04:30:00Z'),
      timezone: 'America/New_York',
      locale: 'de-DE',
      intervalMinutes: 30,
      items: 3,
      specialDates: [{ startDate: midnight, type: 'Type01', tooltip: 'Special hour' }],
    },
  })
  const cells = wrapper.findAll('[data-sap-time]')
  expect(cells.map(cell => cell.get('.sapUiCalItemText').text())).toEqual(['23:30', '0:00', '0:30'])
  expect(cells[1]!.get('.sapUiCalItemHead').text()).toContain('Februar')
  expect(cells[1]!.attributes('title')).toBe('Special hour')
  await cells[1]!.trigger('click')
  expect(wrapper.emitted('select')).toEqual([[{ date: midnight }]])
  wrapper.unmount()
})

it('renders non-Gregorian month boundaries and supports date aggregation methods', async () => {
  const date = new Date(2026, 1, 21)
  const formatter = new Intl.DateTimeFormat('en', { calendar: 'islamic', day: 'numeric', numberingSystem: 'latn' })
  const wrapper = mount(Ui5CalendarMonthInterval, { props: { startDate: date, primaryCalendarType: 'Islamic', months: 2, locale: 'en' } })
  const start = wrapper.vm.getStartDate()
  expect(start <= date).toBe(true)
  expect(formatter.format(start)).toBe('1')
  const selected = { startDate: date }
  wrapper.vm.addSelectedDate(selected)
  await wrapper.vm.$nextTick()
  expect(wrapper.get('[data-sap-month]').attributes('aria-selected')).toBe('true')
  expect(wrapper.vm.removeSelectedDate(selected)).toEqual(selected)
  expect(wrapper.vm.getSelectedDates()).toEqual([])
  wrapper.unmount()
})

it('uses distinct time slots during the daylight-saving fallback', async () => {
  const startDate = new Date('2026-11-01T05:00:00Z')
  const wrapper = mount(Ui5CalendarTimeInterval, {
    props: { startDate, timezone: 'America/New_York', items: 3, intervalMinutes: 60, locale: 'en-US' },
  })
  const cells = wrapper.findAll('[data-sap-time]')
  expect(cells.map(cell => cell.attributes('data-sap-time'))).toEqual(['202611010100', '202611010100', '202611010200'])
  expect(cells[0]?.attributes('data-slot-key')).not.toBe(cells[1]?.attributes('data-slot-key'))
  await cells[1]!.trigger('click')
  expect(wrapper.emitted('select')).toEqual([[{ date: new Date('2026-11-01T06:00:00Z') }]])
  expect(cells.map(cell => cell.attributes('aria-selected'))).toEqual(['false', 'true', 'false'])
  wrapper.unmount()
})
