import type { Ui5SinglePlanningCalendarPublicApi } from '../../packages/ui5-vue/src/ui5SinglePlanningCalendar'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5SinglePlanningCalendar from '../../packages/ui5-vue/src/Ui5SinglePlanningCalendar.vue'
import { ui5SinglePlanningCalendarMetadata } from '../../packages/ui5-vue/src/ui5SinglePlanningCalendarMetadata'

describe('sap.m.SinglePlanningCalendar initial Vue slice', () => {
  it('exposes SAP metadata and renders one entity with bound appointments', () => {
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: {
      id: 'single-calendar',
      title: 'Engineering',
      startDate: new Date(2026, 9, 19),
      appointments: [{ id: 'planning', title: 'Sprint planning', startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 19, 10) }],
    } })
    const api = wrapper.vm as unknown as Ui5SinglePlanningCalendarPublicApi

    expect(api.getMetadata().getName()).toBe('sap.m.SinglePlanningCalendar')
    expect(api.getTitle()).toBe('Engineering')
    expect(wrapper.find('.sapMPlanCalRowHeader').exists()).toBe(false)
    expect(wrapper.findAll('.sapMSinglePCColumn')).toHaveLength(7)
    expect(wrapper.findAll('.sapMSinglePCRow')).toHaveLength(7 * 24)
    expect(wrapper.text()).toContain('Engineering')
    expect(wrapper.get('[data-sap-ui-related="planning"]').text()).toBe('Sprint planning')
    expect(api.getAppointments()).toHaveLength(1)
  })

  it('supports date and view models, navigation and appointment selection', async () => {
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: {
      id: 'single-calendar-events',
      startDate: new Date(2026, 9, 19),
      appointments: [{ id: 'planning', title: 'Sprint planning', startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 19, 10) }],
    } })
    const api = wrapper.vm as unknown as Ui5SinglePlanningCalendarPublicApi

    await wrapper.get('[data-sap-ui-related="planning"]').trigger('click')
    expect(wrapper.emitted('appointmentSelect')).toHaveLength(1)
    expect(wrapper.emitted('appointmentSelect')?.[0]?.[0]).toMatchObject({ parameters: { appointment: { id: 'planning' } } })

    api.setViewKey('Day').nextPage()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:viewKey')).toEqual([['Day']])
    expect(api.getStartDate().getDate()).toBe(20)
    expect(wrapper.emitted('update:startDate')).toHaveLength(1)
  })

  it('keeps the view selector in sync with the selected calendar view', async () => {
    // sap.m.PlanningCalendarHeader -ViewSwitch (SegmentedButton) follows the selected view.
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { id: 'spc', viewKey: 'Week' } })
    const selectedText = () => wrapper.find('#spc-Header-ViewSwitch [aria-selected="true"]').text()

    expect(wrapper.findAll('#spc-Header-ViewSwitch [role="option"]').map(option => option.text())).toEqual(['Day', 'Work Week', 'Week', 'Month'])
    expect(selectedText()).toBe('Week')

    await wrapper.setProps({ viewKey: 'Month' })
    expect(selectedText()).toBe('Month')
    await wrapper.findAll('#spc-Header-ViewSwitch [role="option"]')[0]!.trigger('click')
    expect(wrapper.emitted('update:viewKey')?.at(-1)).toEqual(['Day'])
  })

  it('renders the configured working-hour range and maps SAP hour properties', () => {
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { fullDay: false, startHour: 8, endHour: 17 } })
    const api = wrapper.vm as unknown as Ui5SinglePlanningCalendarPublicApi

    expect(api.getFullDay()).toBe(false)
    expect(api.getStartHour()).toBe(8)
    expect(api.getEndHour()).toBe(17)
    expect(wrapper.findAll('.sapMSinglePCRow')).toHaveLength(7 * 9)
  })

  it('implements the SAPUI5 appointments aggregation, header title, week start and view lookup', async () => {
    const meeting = { id: 'm1', title: 'Standup', startDate: new Date(2026, 0, 7, 9), endDate: new Date(2026, 0, 7, 10) }
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { title: 'Team', startDate: new Date(2026, 0, 7), viewKey: 'Week' } })
    const api = wrapper.vm as unknown as Ui5SinglePlanningCalendarPublicApi
    expect(ui5SinglePlanningCalendarMetadata.getAllPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')).toEqual([])
    api.addAppointment(meeting).insertAppointment({ id: 'm0', title: 'Early', startDate: new Date(2026, 0, 7, 8), endDate: new Date(2026, 0, 7, 9) }, 0)
    expect(api.getAppointments().map(entry => entry.id)).toEqual(['m0', 'm1'])
    expect(api.removeAppointment('m0')?.id).toBe('m0')
    expect(api.getFirstDayOfWeek()).toBe(-1)
    expect(api.getCalendarWeekNumbering()).toBe('Default')
    expect(api.setFirstDayOfWeek(7)).toBeUndefined()
    api.setFirstDayOfWeek(0)
    await wrapper.vm.$nextTick()
    // _formatPickerText: yMMMMd range with " - ".
    expect(wrapper.text()).toContain('January 4, 2026 - January 10, 2026')
    api.setHeaderTitle('Custom header')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[id$="-Header-Title"]').text()).toBe('Custom header')
    expect(api.getTitle()).toBe('Team')
    expect(api.getViewByKey('missing')).toBeNull()
    expect(api.removeAllAppointments()).toHaveLength(1)
    expect(api.getSelectedAppointments()).toEqual([])
  })

  it('renders the SinglePlanningCalendarGrid structure with DatesRow column headers and AM/PM row headers', () => {
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { id: 'grid-spc', viewKey: 'Week', startDate: new Date(2026, 9, 19), appointments: [{ id: 'app', title: 'Review', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 10) }] } })
    expect(wrapper.get('#grid-spc-Grid-columnHeaders').classes()).toEqual(expect.arrayContaining(['sapMSinglePCColumnHeader', 'sapUiCalDatesRow']))
    expect(wrapper.get('#grid-spc-Grid-columnHeaders-20261024').classes()).toContain('sapUiCalItemWeekEnd')
    expect(wrapper.findAll('.sapMSinglePCColumn')).toHaveLength(7)
    expect(wrapper.find('.sapMSinglePCColumn[data-sap-day="20261024-0000"]').classes()).toContain('sapMSinglePCColumnWeekend')
    // en-US weeks start on Sunday (locale first day of week), so Tuesday Oct 20 is column 2.
    expect(wrapper.get('#app-2_0').classes()).toEqual(expect.arrayContaining(['sapMSinglePCAppointmentWrap', 'sapUiCalendarRowApps']))
    if (new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).formatToParts(new Date(2020, 0, 1, 9)).some(part => part.type === 'dayPeriod'))
      expect(wrapper.find('.sapMSinglePCRowHeaderAMPM').exists()).toBe(true)
  })

  it('renders the SinglePlanningCalendarMonthGrid with week numbers, levels and the More link', async () => {
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { id: 'month-spc', viewKey: 'Month', startDate: new Date(2026, 9, 1), appointments: [{ id: 'm0', title: 'M0', startDate: new Date(2026, 9, 20, 8), endDate: new Date(2026, 9, 20, 9) }, { id: 'm1', title: 'M1', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 10) }, { id: 'm2', title: 'M2', startDate: new Date(2026, 9, 20, 10), endDate: new Date(2026, 9, 20, 11) }, { id: 'm3', title: 'M3', startDate: new Date(2026, 9, 20, 11), endDate: new Date(2026, 9, 20, 12) }, { id: 'm4', title: 'M4', startDate: new Date(2026, 9, 20, 12), endDate: new Date(2026, 9, 20, 13) }] } })
    expect(wrapper.get('#month-spc-MonthGrid').classes()).toEqual(expect.arrayContaining(['sapMSinglePCGrid', 'sapMSPCMonthGrid']))
    expect(wrapper.findAll('#month-spc-MonthGrid-Names .sapUiCalWH')).toHaveLength(7)
    expect(wrapper.find('#month-spc-MonthGrid-week-43').exists()).toBe(true)
    // Cozy: 3 visible levels, so 2 appointments plus a "More" link for the remaining 3.
    expect(wrapper.findAll('[data-sap-ui-related^="m"]')).toHaveLength(2)
    expect(wrapper.get('.sapMSPCMonthLnkMore').text()).toBe('3 More')
    await wrapper.get('.sapMSPCMonthLnkMore a').trigger('click')
    expect(wrapper.emitted('moreLinkPress')).toHaveLength(1)
  })

  it('renders all-day blockers, overlapping appointment levels and the now marker like SinglePlanningCalendarGridRenderer', () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const at = (hours: number, minutes = 0) => new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { id: 'geo-spc', viewKey: 'Day', startDate: today, appointments: [
      { id: 'a', title: 'A', startDate: at(9), endDate: at(10, 30) },
      { id: 'b', title: 'B', startDate: at(10), endDate: at(11) },
      { id: 'all', title: 'All day', startDate: today, endDate: tomorrow },
    ] } })
    const blocker = wrapper.get('.sapMSinglePCBlockers [data-sap-ui-related="all"]')
    expect(blocker.attributes('style')).toContain('left: 0%')
    expect(wrapper.find('.sapMSinglePCColumns [data-sap-ui-related="all"]').exists()).toBe(false)
    // Cozy row height 4.3125rem: 9:00 starts at 9 * 4.3125rem; A and B overlap and share the column in halves.
    const first = wrapper.get('.sapMSinglePCColumns [data-sap-ui-related="a"]').attributes('style')
    expect(first).toContain(`top: ${9 * 4.3125}rem`)
    expect(first).toContain('width: 50%')
    expect(wrapper.get('.sapMSinglePCColumns [data-sap-ui-related="b"]').attributes('style')).toContain('left: 50%')
    expect(wrapper.find('#geo-spc-Grid-nowMarker').exists()).toBe(true)
  })

  it('marks NonWorking special dates, Working weekend overrides and hours outside startHour..endHour like SinglePlanningCalendarGridRenderer', async () => {
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { viewKey: 'Week', startDate: new Date(2026, 9, 19), startHour: 8, endHour: 18, fullDay: true, specialDates: [{ startDate: new Date(2026, 9, 21), type: 'NonWorking' }, { startDate: new Date(2026, 9, 24), type: 'Working' }] } })
    await flushPromises()
    const columns = wrapper.findAll('.sapMSinglePCColumn')
    // en-US week Oct 18 (Sun) - Oct 24 (Sat): Sunday is weekend, Wed 21 NonWorking, Sat 24 Working overrides the weekend.
    expect(columns.map(column => column.classes().includes('sapMSinglePCColumnWeekend'))).toEqual([true, false, false, true, false, false, false])
    expect(wrapper.findAll('.sapMSinglePCColumnHeader .sapUiCalItem').map(cell => cell.classes().includes('sapUiCalItemWeekEnd'))).toEqual([true, false, false, true, false, false, false])
    const rows = columns[0]!.findAll('.sapMSinglePCRow')
    expect(rows.map(row => row.classes().includes('sapMSinglePCNonWorkingRow'))).toEqual(Array.from({ length: 24 }, (_, hour) => hour < 8 || hour >= 18))
  })

  it('follows the SAPUI5 1.153 locale week (en-US), picker text, DatesRow headers and 42-day month like the real control', async () => {
    const week = mount(Ui5SinglePlanningCalendar, { props: { id: 'w', viewKey: 'Week', startDate: new Date(2026, 9, 19), specialDates: [{ startDate: new Date(2026, 9, 21), type: 'NonWorking' }, { startDate: new Date(2026, 9, 24), type: 'Working' }], appointments: [{ id: 'off', title: 'Offsite', startDate: new Date(2026, 9, 22), endDate: new Date(2026, 9, 24) }] } })
    expect(week.text()).toContain('October 18, 2026 - October 24, 2026')
    const headers = week.findAll('.sapMSinglePCColumnHeader .sapUiCalItem')
    expect(headers[0]!.classes()).toEqual(expect.arrayContaining(['sapUiCalWDay0', 'sapUiCalFirstWDay', 'sapUiCalItemWeekEnd']))
    expect(headers[0]!.attributes()).toMatchObject({ 'role': 'columnheader', 'aria-label': 'Sunday October 18, 2026', 'title': 'Non-Working Day' })
    expect(headers[3]!.classes()).toEqual(expect.arrayContaining(['sapUiCalWDay3', 'sapUiCalItemNonWorking']))
    expect(headers[3]!.find('.sapUiCalSpecialDate').exists()).toBe(true)
    expect(headers[6]!.classes()).toEqual(expect.arrayContaining(['sapUiCalItemWorking']))
    expect(headers[6]!.classes()).not.toContain('sapUiCalItemWeekEnd')
    // The blockers row keeps the plain weekend, and an all-day appointment ending at midnight includes its end day.
    expect(week.findAll('.sapMSinglePCBlockersColumn').map(column => column.classes('sapMSinglePCBlockersColumnWeekend'))).toEqual([true, false, false, false, false, false, true])
    expect(week.get('.sapMSinglePCBlockers [data-sap-ui-related="off"]').attributes('style')).toContain('right: 0%')
    expect(week.find('.sapMSinglePCBlockers .sapUiCalendarAppTitleWrapper').exists()).toBe(false)
    const month = mount(Ui5SinglePlanningCalendar, { props: { id: 'm', viewKey: 'Month', startDate: new Date(2026, 9, 1) } })
    expect(month.text()).toContain('October 2026')
    expect(month.findAll('.sapMSPCMonthWeek')).toHaveLength(6)
    // WesternTraditional week numbers for en-US: Sep 27 - Oct 3 is week 40.
    expect(month.findAll('.sapMSPCMonthWeekNumber').map(cell => cell.text())).toEqual(['40', '41', '42', '43', '44', '45'])
    await month.setProps({})
    const api = month.vm as unknown as Ui5SinglePlanningCalendarPublicApi
    api.setCalendarWeekNumbering('ISO_8601')
    await month.vm.$nextTick()
    expect(month.findAll('.sapMSPCMonthWeekNumber')[0]!.text()).toBe('40')
    // ISO_8601 also moves the first day of the week to Monday (Sep 28).
    expect(month.findAll('.sapMSPCMonthWeek')[0]!.findAll('.sapMSPCMonthDay')[0]!.text()).toContain('28')
  })

  it('renders nonWorkingPeriods and the hour cell descriptions like SinglePlanningCalendarGridRenderer#renderRows', () => {
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { viewKey: 'Day', startDate: new Date(2026, 9, 19), appointments: [{ id: 'a', title: 'A', startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 19, 10) }], nonWorkingPeriods: [{ date: new Date(2026, 9, 19), timeRange: { start: '12:00', end: '13:30' } }] } })
    const cell = (hour: number) => wrapper.get(`.sapMSinglePCRow[data-sap-hour="${hour}"]`)
    expect(cell(12).findAll('div').map(part => [part.classes('sapMSinglePCNonWorkingPeriod'), part.attributes('style')])).toEqual([[true, 'height: 150%;']])
    expect(cell(13).findAll('div').map(part => [part.classes('sapMSinglePCNonWorkingPeriod'), part.attributes('style')])).toEqual([[true, 'height: 50%;'], [false, 'height: 50%;']])
    expect(cell(14).findAll('div')).toHaveLength(0)
    expect(cell(9).attributes()).toMatchObject({ 'data-sap-start-date': '20261019-0900', 'data-sap-end-date': '20261019-1000', 'aria-labelledby': '20261019-0900-Descr' })
    expect(cell(9).get('[id="20261019-0900-Descr"]').text()).toMatch(/^Start Time: .+, End Time: .+Contains appointments$/)
    expect(cell(11).get('.sapUiInvisibleText').text()).not.toContain('Contains appointments')
    expect(wrapper.get('.sapMSinglePCColumn').attributes('data-sap-day')).toBe('20261019-0000')
  })

  it('drags, resizes and creates appointments on the 30-minute placeholders like SinglePlanningCalendarGrid', async () => {
    const appointment = { id: 'review', title: 'Review', startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 19, 10) }
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { startDate: new Date(2026, 9, 19), appointments: [appointment], fullDay: true } })
    const app = () => wrapper.get('.sapMSinglePCAppointmentWrap[data-sap-ui-related="review"]')
    // Disabled by default: not draggable, no resize handles, no overlay while idle.
    expect(app().attributes('data-sap-ui-draggable')).toBe('false')
    expect(wrapper.find('.sapMSinglePCAppResizeHandleBottom').exists()).toBe(false)
    const column = wrapper.findAll('.sapMSinglePCColumn')[1]!
    expect(column.element.firstElementChild?.className).toBe('sapMSinglePCOverlay')
    const placeholders = column.findAll('.sapMSinglePCPlaceholder')
    expect(placeholders).toHaveLength(48)
    expect(placeholders[23]!.attributes('data-sap-start-date')).toBe('20261019-1130')

    await wrapper.setProps({ enableAppointmentsDragAndDrop: true, enableAppointmentsResize: true, enableAppointmentsCreate: true })
    expect(app().attributes('data-sap-ui-draggable')).toBe('true')
    await app().trigger('dragstart')
    expect(column.get('.sapMSinglePCOverlay').classes()).toContain('sapMSinglePCOverlayDragging')
    await placeholders[23]!.trigger('drop', { ctrlKey: true })
    expect(wrapper.emitted('appointmentDrop')?.[0]?.[0]).toMatchObject({ parameters: { appointment, startDate: new Date(2026, 9, 19, 11, 30), endDate: new Date(2026, 9, 19, 12, 30), copy: true } })
    // Dropping at the same start does not fire.
    await app().trigger('dragstart')
    await placeholders[18]!.trigger('drop')
    expect(wrapper.emitted('appointmentDrop')).toHaveLength(1)

    // Bottom handle keeps the start, the end becomes the placeholder end; the top handle keeps the end.
    await wrapper.get('.sapMSinglePCAppResizeHandleBottom').trigger('mousedown')
    await app().trigger('dragstart')
    await placeholders[22]!.trigger('drop')
    expect(wrapper.emitted('appointmentResize')?.[0]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 19, 11, 30) } })
    await wrapper.get('.sapMSinglePCAppResizeHandleTop').trigger('mousedown')
    await app().trigger('dragstart')
    await placeholders[14]!.trigger('drop')
    expect(wrapper.emitted('appointmentResize')?.[1]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 19, 7), endDate: new Date(2026, 9, 19, 10) } })

    // Create: from the dragged row (top half) to the drop placeholder end, only in the same column.
    const rows = column.findAll('.sapMSinglePCRow')
    expect(rows[14]!.attributes('draggable')).toBe('true')
    await rows[14]!.trigger('dragstart')
    const other = wrapper.findAll('.sapMSinglePCColumn')[2]!.findAll('.sapMSinglePCPlaceholder')[30]!
    const dragOver = new Event('dragover', { cancelable: true })
    other.element.dispatchEvent(dragOver)
    expect(dragOver.defaultPrevented).toBe(false)
    await placeholders[31]!.trigger('drop')
    expect(wrapper.emitted('appointmentCreate')?.[0]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 19, 14), endDate: new Date(2026, 9, 19, 16) } })
    expect(column.get('.sapMSinglePCOverlay').classes()).not.toContain('sapMSinglePCOverlayDragging')
  })

  it('drops appointments on the blockers row as all-day entries', async () => {
    const appointment = { id: 'meeting', title: 'Meeting', startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 19, 10) }
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { startDate: new Date(2026, 9, 19), appointments: [appointment], enableAppointmentsDragAndDrop: true } })
    await wrapper.get('[data-sap-ui-related="meeting"]').trigger('dragstart')
    const blockers = wrapper.findAll('.sapMSinglePCBlockersColumns .sapMSinglePCPlaceholder')
    expect(blockers).toHaveLength(7)
    await blockers[3]!.trigger('drop')
    expect(wrapper.emitted('appointmentDrop')?.[0]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 21), endDate: new Date(2026, 9, 21), copy: false } })
  })

  it('moves Month view appointments by whole days like SinglePlanningCalendarMonthGrid', async () => {
    const appointment = { id: 'trip', title: 'Trip', startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 20, 17) }
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { startDate: new Date(2026, 9, 19), viewKey: 'Month', appointments: [appointment] } })
    const days = wrapper.findAll('.sapMSPCMonthDay')
    expect(days[0]!.element.firstElementChild?.className).toBe('sapMSinglePCOverlay')
    expect(wrapper.get('[data-sap-ui-related="trip"]').attributes('draggable')).toBe('false')
    await wrapper.setProps({ enableAppointmentsDragAndDrop: true })
    await wrapper.get('[data-sap-ui-related="trip"]').trigger('dragstart')
    expect(days[0]!.get('.sapMSinglePCOverlay').classes()).toContain('sapMSinglePCOverlayDragging')
    // The month starts on Sunday September 27; October 22 is index 25. The time of day is dropped (CalendarDate).
    await days[25]!.get('.sapMSinglePCPlaceholder').trigger('drop', { metaKey: true })
    expect(wrapper.emitted('appointmentDrop')?.[0]?.[0]).toMatchObject({ parameters: { appointment, startDate: new Date(2026, 9, 22), endDate: new Date(2026, 9, 23), copy: true } })
    await wrapper.get('[data-sap-ui-related="trip"]').trigger('dragstart')
    await days[22]!.get('.sapMSinglePCPlaceholder').trigger('drop')
    expect(wrapper.emitted('appointmentDrop')).toHaveLength(1)
  })
})
