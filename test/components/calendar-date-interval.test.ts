import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5CalendarIntervalDates, ui5CalendarShiftInterval, ui5CalendarWeekGroups, ui5CalendarWeekNumber } from '../../packages/ui5-vue/src/ui5CalendarDateInterval'
import Ui5CalendarDateInterval from '../../packages/ui5-vue/src/Ui5CalendarDateInterval.vue'

describe('calendar date interval helpers', () => {
  it('builds consecutive dates and shifts by the day count', () => {
    const dates = ui5CalendarIntervalDates(new Date(2026, 10, 29), 4)
    expect(dates.map(date => date.getDate())).toEqual([29, 30, 1, 2])
    expect(ui5CalendarShiftInterval(new Date(2026, 10, 25), 7, 1)).toEqual(new Date(2026, 11, 2))
    expect(ui5CalendarShiftInterval(new Date(2026, 10, 25), 7, -1)).toEqual(new Date(2026, 10, 18))
  })

  it('numbers weeks like SAPUI5 1.153 for en-US (Sunday weeks) and ISO otherwise', () => {
    expect(ui5CalendarWeekNumber(new Date(2026, 10, 25), 0)).toBe(48)
    expect(ui5CalendarWeekNumber(new Date(2026, 10, 29), 0)).toBe(49)
    expect(ui5CalendarWeekNumber(new Date(2026, 10, 25), 1)).toBe(48)
    expect(ui5CalendarWeekGroups(ui5CalendarIntervalDates(new Date(2026, 10, 25), 7), 0)).toEqual([{ week: 48, days: 4 }, { week: 49, days: 3 }])
  })
})

describe('sap.ui.unified.CalendarDateInterval', () => {
  it('renders the head, the day names, seven days and the week numbers', () => {
    const wrapper = mount(Ui5CalendarDateInterval, { props: { id: 'c', startDate: new Date(2026, 10, 25), days: 7, locale: 'en-US' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapUiCal', 'sapUiCalInt', 'sapUiCalDateInt', 'sapUiCalWithDayNamesLine', 'sapUiCalWithWeekNumbers']))
    expect(wrapper.get('.sapUiCalHeadB1').text()).toBe('November')
    expect(wrapper.get('.sapUiCalHeadB2').text()).toBe('2026')
    expect(wrapper.findAll('.sapUiCalWH').map(header => header.get('span').text())).toEqual(['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'])
    const items = wrapper.findAll('.sapUiCalItem')
    expect(items).toHaveLength(7)
    expect(items[0]!.attributes()).toMatchObject({ 'data-sap-day': '20261125', 'role': 'gridcell', 'aria-label': 'November 25, 2026' })
    expect(items[3]!.classes()).toContain('sapUiCalItemWeekEnd')
    expect(wrapper.findAll('.sapUiCalRowWeekNumber').map(week => week.text())).toEqual(['Week 48', 'Week 49'])
  })

  it('moves the interval with previous / next and selects a day', async () => {
    const wrapper = mount(Ui5CalendarDateInterval, { props: { id: 'c', startDate: new Date(2026, 10, 25), days: 7, locale: 'en-US' } })
    await wrapper.get('.sapUiCalHeadNext').trigger('click')
    expect(wrapper.get('.sapUiCalItem').attributes('data-sap-day')).toBe('20261202')
    expect(wrapper.get('.sapUiCalHeadB1').text()).toBe('December')
    await wrapper.get('.sapUiCalItem').trigger('click')
    expect(wrapper.emitted('select')).toHaveLength(1)
    expect(wrapper.get('.sapUiCalItem').attributes('aria-selected')).toBe('true')
    await wrapper.get('.sapUiCalHeadPrev').trigger('click')
    expect(wrapper.get('.sapUiCalItem').attributes('data-sap-day')).toBe('20261125')
  })
})

describe('sap.ui.unified.CalendarDateInterval minDate / maxDate', () => {
  it('disables days outside the range and the header arrows at its edges', async () => {
    const wrapper = mount(Ui5CalendarDateInterval, { props: { id: 'dm', startDate: new Date(2026, 10, 23), days: 5, minDate: new Date(2026, 10, 24, 15), maxDate: new Date(2026, 10, 26) } })
    const items = wrapper.findAll('.sapUiCalItem')
    expect(items.map(item => item.classes().includes('sapUiCalItemDsbl'))).toEqual([true, false, false, false, true])
    expect(items[0]!.attributes('aria-disabled')).toBe('true')
    expect(wrapper.get('.sapUiCalHeadPrev').attributes('disabled')).toBeDefined()
    expect(wrapper.get('.sapUiCalHeadNext').classes()).toContain('sapUiCalDsbl')
    await items[4]!.trigger('click')
    expect(wrapper.emitted('select')).toBeUndefined()
    await wrapper.get('.sapUiCalHeadPrev').trigger('click')
    expect(wrapper.emitted('startDateChange')).toBeUndefined()
  })
})

describe('sap.ui.unified.CalendarDateInterval 1.153 pickers, special dates and selection', () => {
  const start = new Date(2026, 10, 25)
  const mountCdi = (props: Record<string, unknown> = {}) => mount(Ui5CalendarDateInterval, { attachTo: document.body, props: { id: 'cd', startDate: start, days: 7, locale: 'en-US', ...props } })

  it('renders special dates, NonWorking days and disabled dates with the DatesRow ids and titles', () => {
    const w = mountCdi({
      specialDates: [{ startDate: new Date(2026, 10, 26), type: 'Type01', tooltip: 'Holiday' }, { startDate: new Date(2026, 10, 27), type: 'NonWorking' }],
      disabledDates: [{ startDate: new Date(2026, 10, 28) }],
    })
    const type01 = w.get('#cd--Month0-20261126')
    expect(type01.classes()).toContain('sapUiCalItemType01')
    expect(type01.find('.sapUiCalSpecialDate').exists()).toBe(true)
    expect(type01.attributes('title')).toBe('Holiday')
    const nonWorking = w.get('#cd--Month0-20261127')
    expect(nonWorking.classes()).toEqual(expect.arrayContaining(['sapUiCalItemWeekEnd', 'sapUiCalItemNonWorking']))
    expect(nonWorking.attributes('title')).toBe('Non-Working Day')
    expect(w.get('#cd--Month0-20261128').classes()).toContain('sapUiCalItemDsbl')
    expect(w.get('#cd--Month0-20261128').attributes('aria-disabled')).toBe('true')
    w.unmount()
  })

  it('opens an inline month picker of ceil(days / 3) months and keeps the row position', async () => {
    const w = mountCdi()
    await w.get('#cd--Head-B1').trigger('click')
    expect(w.findAll('#cd--MP .sapUiCalItem').map(item => item.attributes('id'))).toEqual(['cd--MP-m9', 'cd--MP-m10', 'cd--MP-m11'])
    expect(w.find('#cd--Head-B1').exists()).toBe(false)
    expect(w.get('#cd--Head-B2').classes()).toEqual(expect.arrayContaining(['sapUiCalHeadBFirst', 'sapUiCalHeadBLast', 'sapUiCalSingleYearButton']))
    expect(w.get('#cd--Head-next').attributes('disabled')).toBeDefined()
    await w.get('#cd--Head-prev').trigger('click')
    expect(w.findAll('#cd--MP .sapUiCalItem').map(item => item.text())).toEqual(['July', 'August', 'September'])
    await w.get('#cd--MP-m7').trigger('click')
    expect(w.get('.sapUiCalItem[data-sap-day]').attributes('data-sap-day')).toBe('20260825')
    expect(w.emitted('startDateChange')?.at(-1)?.[0]).toEqual({ startDate: new Date(2026, 7, 25) })
    w.unmount()
  })

  it('opens an inline year picker of floor(days / 2) years centered on the year', async () => {
    const w = mountCdi()
    await w.get('#cd--Head-B2').trigger('click')
    expect(w.findAll('#cd--YP .sapUiCalItem').map(item => item.text())).toEqual(['2025', '2026', '2027'])
    expect(w.get('#cd--Head-B2').text()).toBe('2025 - 2027')
    expect(w.get('#cd--Head-prev').attributes('aria-label')).toBe('Previous Year Range')
    await w.get('#cd--YP-y20270101').trigger('click')
    expect(w.get('.sapUiCalItem[data-sap-day]').attributes('data-sap-day')).toBe('20271125')
    w.unmount()
  })

  it('selects an interval and multiple days', async () => {
    const interval = mountCdi({ intervalSelection: true })
    await interval.get('#cd--Month0-20261126').trigger('click')
    await interval.get('#cd--Month0-20261129').trigger('click')
    expect(interval.get('#cd--Month0-20261126').classes()).toContain('sapUiCalItemSelStart')
    expect(interval.get('#cd--Month0-20261127').classes()).toContain('sapUiCalItemSelBetween')
    expect(interval.get('#cd--Month0-20261129').classes()).toContain('sapUiCalItemSelEnd')
    expect(interval.emitted('update:selectedDates')?.at(-1)).toEqual([[{ startDate: new Date(2026, 10, 26), endDate: new Date(2026, 10, 29) }]])
    interval.unmount()
    const multi = mountCdi({ singleSelection: false })
    await multi.get('#cd--Month0-20261126').trigger('click')
    await multi.get('#cd--Month0-20261128').trigger('click')
    expect(multi.findAll('.sapUiCalItemSel')).toHaveLength(2)
    await multi.get('#cd--Month0-20261126').trigger('click')
    expect(multi.findAll('.sapUiCalItemSel')).toHaveLength(1)
    multi.unmount()
  })

  it('shifts the interval when the focus moves past the row edge and fires cancel on Escape', async () => {
    const w = mountCdi()
    const last = w.get('#cd--Month0-20261201')
    await last.trigger('keydown', { key: 'ArrowRight' })
    expect(w.findAll('.sapUiCalItem[data-sap-day]').map(item => item.attributes('data-sap-day'))[0]).toBe('20261126')
    expect(w.get('#cd--Month0-20261202').attributes('tabindex')).toBe('0')
    await w.get('#cd--Month0-20261202').trigger('keydown', { key: 'Escape' })
    expect(w.emitted('cancel')).toHaveLength(1)
    w.unmount()
  })

  it('shows the joined month header with more than 10 days and the single Month Year button with pickerPopup', () => {
    const large = mountCdi({ days: 14 })
    expect(large.classes()).toContain('sapUiCalIntLarge')
    expect(large.get('#cd--Head-B1').text()).toBe('November – December')
    large.unmount()
    const popup = mountCdi({ pickerPopup: true })
    expect(popup.find('#cd--Head-B2').exists()).toBe(false)
    expect(popup.get('#cd--Head-B1').text()).toBe('November 2026')
    popup.unmount()
  })
})
