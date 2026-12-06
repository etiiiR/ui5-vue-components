import type { Ui5PlanningCalendarPublicApi } from '../../packages/ui5-vue/src/ui5PlanningCalendar'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { buildPlanningCalendarIntervals, getPlanningCalendarAppointmentRange, planningCalendarCreatePosition, planningCalendarDropPosition, planningCalendarResizePosition, shiftPlanningCalendarDate } from '../../packages/ui5-vue/src/ui5PlanningCalendar'
import Ui5PlanningCalendar from '../../packages/ui5-vue/src/Ui5PlanningCalendar.vue'
import { ui5PlanningCalendarMetadata } from '../../packages/ui5-vue/src/ui5PlanningCalendarMetadata'
import Ui5SegmentedButton from '../../packages/ui5-vue/src/Ui5SegmentedButton.vue'

describe('sap.m.PlanningCalendar initial Vue slice', () => {
  it('builds Hour, Week and Month interval labels and advances by the current view', () => {
    const start = new Date(2026, 9, 20, 8, 30)
    expect(buildPlanningCalendarIntervals(start, 'Hour').map(interval => interval.date.getHours()).slice(0, 3)).toEqual([8, 9, 10])
    expect(buildPlanningCalendarIntervals(start, 'Week')).toHaveLength(7)
    expect(buildPlanningCalendarIntervals(start, 'Month')).toHaveLength(12)
    expect(buildPlanningCalendarIntervals(new Date(2026, 1, 1), 'OneMonth')).toHaveLength(28)
    expect(buildPlanningCalendarIntervals(new Date(2028, 1, 1), 'OneMonth')).toHaveLength(29)
    expect(shiftPlanningCalendarDate(start, 'Week', 1).getDate()).toBe(27)
    expect(shiftPlanningCalendarDate(start, 'Month', 1).getFullYear()).toBe(2027)
  })

  it('computes clipped appointment intervals and hides appointments outside the view', () => {
    const start = new Date(2026, 9, 20, 8)
    const range = getPlanningCalendarAppointmentRange({ title: 'Shift', startDate: new Date(2026, 9, 20, 7), endDate: new Date(2026, 9, 20, 10) }, start, 'Hour')
    expect(range).toEqual({ start: 1, span: 2, visible: true })
    expect(getPlanningCalendarAppointmentRange({ startDate: new Date(2026, 9, 21), endDate: new Date(2026, 9, 21, 1) }, start, 'Hour').visible).toBe(false)
  })

  it('renders SAP metadata, the empty state, rows and appointments', async () => {
    const wrapper = mount(Ui5PlanningCalendar, { props: { id: 'planning', startDate: new Date(2026, 9, 20, 8), rows: [{ id: 'ops', title: 'Operations', appointments: [{ id: 'meeting', title: 'Team meeting', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 10) }] }] } })
    const api = wrapper.vm
    expect(wrapper.classes()).toContain('sapMPlanCal')
    expect(wrapper.attributes('role')).toBe('region')
    expect(api.getMetadata().getName()).toBe('sap.m.PlanningCalendar')
    expect(api.getViewKey()).toBe('Hour')
    expect(wrapper.get('#ops-Head').text()).toContain('Operations')
    expect(wrapper.get('#meeting').classes()).toEqual(expect.arrayContaining(['sapUiCalendarApp', 'sapUiCalendarAppType01']))
    expect(wrapper.get('#meeting-Title').text()).toBe('Team meeting')
    expect(wrapper.get('#ops-CalRow-Apps').classes()).toContain('sapUiCalendarRowApps')
    expect(wrapper.find('.sapMPlanCalNoData').exists()).toBe(false)

    await wrapper.setProps({ rows: [] })
    expect(wrapper.get('#planning-Table-nodata').text()).toBe('No data')
  })

  it('supports Vue-bound dates/views, row selection and calendar events', async () => {
    const start = new Date(2026, 9, 20, 8)
    const wrapper = mount(Ui5PlanningCalendar, { props: { startDate: start, rows: [{ id: 'ops', title: 'Operations', appointments: [{ id: 'meeting', title: 'Team meeting', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 10) }] }] } })
    const api = wrapper.vm
    api.setViewKey('Week').nextPage()
    await wrapper.vm.$nextTick()
    expect(api.getViewKey()).toBe('Week')
    expect(wrapper.emitted('update:viewKey')).toEqual([['Week']])
    expect(wrapper.emitted('viewChange')).toHaveLength(1)
    expect(api.getStartDate().getDate()).toBe(27)
    expect(wrapper.emitted('update:startDate')?.[0]?.[0]).toBeInstanceOf(Date)
    expect(wrapper.emitted('startDateChange')).toHaveLength(1)

    await wrapper.get('#ops-Head').trigger('click')
    expect(wrapper.emitted('rowSelectionChange')).toHaveLength(1)
    expect(wrapper.emitted('update:rows')?.[0]?.[0]).toMatchObject([{ id: 'ops', selected: true }])
    expect(wrapper.emitted('rowHeaderPress')).toHaveLength(1)
    // Appointments outside the visible range are not rendered (CalendarRow#_calculateVisibleAppointments).
    expect(wrapper.find('#meeting').exists()).toBe(false)
    api.setStartDate(start)
    await wrapper.vm.$nextTick()
    await wrapper.get('#meeting').trigger('click')
    expect(wrapper.emitted('appointmentSelect')?.[0]?.[0]).toMatchObject({ parameters: { appointment: { id: 'meeting' }, row: { id: 'ops' } } })
  })

  it('implements the SAPUI5 rows aggregation, row selection and selected appointments', async () => {
    const appointment = { id: 'a1', title: 'Review', startDate: new Date(2026, 0, 5, 9), endDate: new Date(2026, 0, 5, 10) }
    const wrapper = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 0, 5, 8), singleSelection: false, rows: [{ id: 'r1', title: 'Anna', appointments: [appointment] }] } })
    const api = wrapper.vm as unknown as Ui5PlanningCalendarPublicApi
    expect(ui5PlanningCalendarMetadata.getAllPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')).toEqual([])
    api.addRow({ id: 'r3', title: 'Cleo' }).insertRow({ id: 'r2', title: 'Ben' }, 1)
    expect(api.getRows().map(row => row.id)).toEqual(['r1', 'r2', 'r3'])
    api.selectAllRows(true)
    expect(api.getSelectedRows()).toHaveLength(3)
    api.selectAllRows(false)
    expect(api.getSelectedRows()).toEqual([])
    expect(api.removeRow('r2')?.id).toBe('r2')
    api.fireAppointmentSelect(api.getRows()[0]!, appointment)
    expect(api.getSelectedAppointments().map(entry => entry.id)).toEqual(['a1'])
    expect(api.removeAllRows()).toHaveLength(2)
    expect(api.destroyRows().getRows()).toEqual([])
    await wrapper.setProps({ singleSelection: true, rows: [{ id: 'x' }] })
    api.selectAllRows(true)
    expect(api.getSelectedRows()).toEqual([])
  })

  it('renders the sap.m.PlanningCalendarHeader actions and navigation toolbars and navigates through them', async () => {
    const wrapper = mount(Ui5PlanningCalendar, { attachTo: document.body, props: { id: 'pc', startDate: new Date(2026, 9, 20, 8), viewKey: 'Day', rows: [{ id: 'r1', title: 'Row' }] } })
    await flushPromises()
    expect(wrapper.get('#pc').attributes('aria-roledescription')).toBe('Planning calendar')
    expect(wrapper.get('#pc-Descr').text()).toBe('Planning calendar')
    expect(wrapper.get('#pc-SelDescr').text()).toBe('View calendar by')
    expect(wrapper.get('#pc-Header').classes()).toContain('sapMPCHead')
    // PlanningCalendar#_createTable: sap.m.Table markup the theme rules target (.sapMPlanCal > .sapMList > table > tbody > tr > td).
    expect(wrapper.get('#pc > #pc-Table.sapMList > table.sapMListTbl > tbody > tr#r1-CLI > td#r1-Head').classes()).toContain('sapMPlanCalRowHead')
    expect(wrapper.get('#r1-CLI > td.sapMPlanCalAppRow > #r1-CalRow').classes()).toContain('sapUiCalendarRow')
    expect(wrapper.get('#pc-InfoToolbar > #pc-CalHead').classes()).toContain('sapMPlanCalHead')
    // Day view: DatesRow interval header without its own name line (weekday and date in each item).
    expect(wrapper.get('#pc-DatesRow').classes()).toEqual(expect.arrayContaining(['sapUiCalDatesRow', 'sapUiCalRow', 'sapUiCalNoNameLine']))
    expect(wrapper.get('#pc-DatesRow-20261020 .sapUiCalItemText').text()).toBe('20')
    expect(wrapper.get('#pc-DatesRow-20261024').classes()).toContain('sapUiCalItemWeekEnd')
    expect(wrapper.get('#pc-Header-ActionsToolbar').classes()).toContain('sapMPCHeadActionsToolbar')
    expect(wrapper.get('#pc-Header-NavToolbar').classes()).toContain('sapMPCHeadNavToolbar')
    // More than four views: _convertViewSwitchToSelect (Select with the visible "View:" label).
    expect(wrapper.get('#pc-Header-ViewSwitchLabel').text()).toContain('View:')
    expect(wrapper.find('#pc-Header-ViewSwitch.sapMSegBSelectWrapper #pc-Header-ViewSwitch-select').exists()).toBe(true)
    expect(wrapper.get('#pc-Header-NavToolbar-TodayBtn').text()).toBe('Today')
    expect(wrapper.get('#pc-Header-NavToolbar-PrevBtn').attributes('title')).toBe('Navigate backward')
    expect(wrapper.get('#pc-Header-NavToolbar-PickerBtn').attributes('aria-haspopup')).toBe('dialog')

    await wrapper.get('#pc-Header-NavToolbar-NextBtn').trigger('click')
    expect((wrapper.emitted('update:startDate')?.at(-1)?.[0] as Date).getTime()).toBeGreaterThan(new Date(2026, 9, 20, 8).getTime())
    wrapper.findComponent(Ui5SegmentedButton).vm.$emit('update:selectedKey', 'Week')
    await flushPromises()
    expect(wrapper.emitted('update:viewKey')?.at(-1)).toEqual(['Week'])

    await wrapper.get('#pc-Header-NavToolbar-PickerBtn').trigger('click')
    await flushPromises()
    expect(document.getElementById('pc-Header-Cal')).not.toBeNull()
    wrapper.unmount()
  })

  it('renders the MultiSelect selection column and the -All select-all CheckBox when singleSelection is false', async () => {
    const wrapper = mount(Ui5PlanningCalendar, { attachTo: document.body, props: { id: 'mpc', singleSelection: false, startDate: new Date(2026, 9, 20, 8), rows: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }] } })
    await flushPromises()
    expect(wrapper.get('#mpc-CalHead #mpc-All').text()).toContain('Select All')
    expect(wrapper.findAll('td.sapMListTblSelCol .sapMLIBSelectM')).toHaveLength(2)
    await wrapper.get('#a-CLI-selectMulti').trigger('click')
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ parameters: { rows: [{ id: 'a', selected: true }] } })
    await wrapper.get('#mpc-All').trigger('click')
    expect(wrapper.emitted('update:rows')?.at(-1)?.[0]).toMatchObject([{ id: 'a', selected: true }, { id: 'b', selected: true }])
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ parameters: { rows: [{ id: 'b' }] } })
    wrapper.unmount()

    const single = mount(Ui5PlanningCalendar, { props: { id: 'spc', startDate: new Date(2026, 9, 20, 8), rows: [{ id: 'c', title: 'C' }] } })
    expect(single.find('#spc-All').exists()).toBe(false)
    expect(single.find('.sapMListTblSelCol').exists()).toBe(false)
  })

  it('applies the stickyHeader classes (sapMPCSticky, table sapMSticky2) and offsets the interval row by the header', async () => {
    const wrapper = mount(Ui5PlanningCalendar, { attachTo: document.body, props: { id: 'sticky-pc', stickyHeader: true, startDate: new Date(2026, 9, 20, 8), rows: [{ id: 's1', title: 'S1' }] } })
    await flushPromises()
    expect(wrapper.get('#sticky-pc').classes()).toContain('sapMPCSticky')
    expect(wrapper.get('#sticky-pc-Table').classes()).toEqual(expect.arrayContaining(['sapMSticky', 'sapMSticky2']))
    expect(wrapper.get('#sticky-pc-Table > .sapMListInfoTBarContainer').attributes('style')).toContain('top:')
    wrapper.unmount()

    const plain = mount(Ui5PlanningCalendar, { props: { id: 'plain-pc', startDate: new Date(2026, 9, 20, 8), rows: [{ id: 'p1', title: 'P1' }] } })
    expect(plain.get('#plain-pc').classes()).not.toContain('sapMPCSticky')
    expect(plain.get('#plain-pc-Table').classes()).not.toContain('sapMSticky')
  })

  it('marks row non-working hours/days and renders interval headers over fully covered intervals like CalendarRowRenderer', async () => {
    const wrapper = mount(Ui5PlanningCalendar, { props: { id: 'nw-pc', startDate: new Date(2026, 9, 20, 8), rows: [{ id: 'r1', title: 'R1', nonWorkingHours: [8, 12], intervalHeaders: [{ id: 'ih', title: 'Release', type: 'Type06', startDate: new Date(2026, 9, 20, 13), endDate: new Date(2026, 9, 20, 15, 30) }] }] } })
    await flushPromises()
    const ints = wrapper.findAll('#r1-CalRow .sapUiCalendarRowAppsInt')
    expect(ints.map(int => int.classes().includes('sapUiCalendarRowAppsNoWork'))).toEqual([true, false, false, false, true, false, false, false, false, false, false, false])
    const header = wrapper.get('#ih')
    expect(header.classes()).toEqual(expect.arrayContaining(['sapUiCalendarRowAppsIntHead', 'sapUiCalendarRowAppsIntHeadFirst', 'sapUiCalendarRowAppsIntHeadType06']))
    // 13:00-15:30 fully covers the 13 and 14 o'clock intervals (5 and 6 of 12).
    expect(header.attributes('style')).toContain(`left: ${100 / 12 * 5}%`)
    expect(header.attributes('style')).toContain(`right: ${100 / 12 * 5}%`)
    expect(header.get('.sapUiCalendarRowAppsIntHeadTitle').text()).toBe('Release')

    await wrapper.setProps({ viewKey: 'Week', startDate: new Date(2026, 9, 19), rows: [{ id: 'r2', title: 'R2', nonWorkingDays: [1] }] })
    expect(wrapper.findAll('#r2-CalRow .sapUiCalendarRowAppsInt').map(int => int.classes().includes('sapUiCalendarRowAppsNoWork'))).toEqual([true, false, false, false, false, false, false])

    await wrapper.setProps({ showIntervalHeaders: false })
    expect(wrapper.find('#r2-CalRow .sapUiCalendarRowAppsIntHead').exists()).toBe(false)
    expect(wrapper.get('#r2-CalRow .sapUiCalendarRowAppsInt').classes()).toContain('sapUiCalendarRowAppsIntNoHead')
  })

  it('follows the SAPUI5 1.153 size layout: sapMSize1 pops the CalendarRow in, 6 hours, yMMMMd picker text', async () => {
    const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapMPlanCal') ? 722 : 0
    })
    const rows = [{ id: 'eng', title: 'Engineering', text: 'Platform team', appointments: [{ id: 'rev', title: 'Review', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 11) }] }]
    const wrapper = mount(Ui5PlanningCalendar, { attachTo: document.body, props: { id: 'sz', startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows } })
    await flushPromises()
    expect(wrapper.get('#sz').classes()).toContain('sapMSize1')
    expect(wrapper.findAll('#sz-TimesRow .sapUiCalItem')).toHaveLength(6)
    expect(wrapper.get('#sz-Header-NavToolbar-PickerBtn').text()).toBe('October 20, 2026')
    // Pop-in: the row keeps only the row header, the CalendarRow moves into the -CLI-sub row.
    expect(wrapper.find('#eng-CLI .sapMPlanCalAppRow').exists()).toBe(false)
    expect(wrapper.get('tbody').classes()).toContain('sapMListTblHasPopin')
    expect(wrapper.find('#eng-CLI-sub.sapMListTblSubRow #eng-CLI-subcont.sapMListTblSubCnt .sapMPlanCalAppRow #eng-CalRow').exists()).toBe(true)
    // Regular appointments take two levels even without text (appointmentsReducedHeight false).
    expect(wrapper.get('#eng-CalRow .sapUiCalendarApp').classes()).toEqual(expect.arrayContaining(['sapUiCalendarAppHeight2']))
    expect(wrapper.get('#sz-Table-listUl').classes()).toEqual(expect.arrayContaining(['sapMListUl', 'sapMListShowSeparatorsAll', 'sapMListModeSingleSelectMaster']))
    // The arrows move by the visible interval count (6 hours on size 1).
    await wrapper.get('#sz-Header-NavToolbar-NextBtn').trigger('click')
    expect((wrapper.emitted('update:startDate')?.at(-1)?.[0] as Date).getHours()).toBe(14)
    width.mockRestore()
    wrapper.unmount()
  })

  it('renders row nonWorkingPeriods as CalendarRow sapUiCalendarRowAppsIntNoWork parts in the Hour view', async () => {
    const rows = [{ id: 'eng', title: 'Engineering', nonWorkingPeriods: [{ date: new Date(2026, 9, 20), timeRange: { start: '09:15', end: '09:45' } }] }]
    const wrapper = mount(Ui5PlanningCalendar, { props: { id: 'nw', startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows } })
    await flushPromises()
    const parts = wrapper.findAll('#eng-CalRow-AppsInt1 > .sapUiCalendarRowAppsIntNoWork > div').map(part => [part.classes('sapUiCalendarRowAppsNoWork'), part.attributes('style')])
    expect(parts).toEqual([[false, 'width: 25%; height: inherit; display: inline-block;'], [true, 'width: 50%; height: inherit; display: inline-block;'], [false, 'width: 25%; height: inherit; display: inline-block;']])
    expect(wrapper.findAll('.sapUiCalendarRowAppsIntNoWork')).toHaveLength(1)
    // Only the Hour interval type renders them (CalendarRowRenderer#renderInterval).
    await wrapper.setProps({ viewKey: 'Day' })
    expect(wrapper.find('.sapUiCalendarRowAppsIntNoWork').exists()).toBe(false)
  })

  it('supports custom PlanningCalendarViews with intervals per size and CalendarRow sub-intervals', async () => {
    const views = [
      { key: 'Quarter', intervalType: 'Hour' as const, description: 'Quarter hours', intervalsL: 8, showSubIntervals: true },
      { key: 'DaysHours', intervalType: 'Day' as const, description: 'Days with hours', intervalsL: 7, showSubIntervals: true },
    ]
    const rows = [{ id: 'eng', title: 'Engineering', nonWorkingHours: [8, 12] }]
    const wrapper = mount(Ui5PlanningCalendar, { props: { id: 'cv', startDate: new Date(2026, 9, 20, 8), viewKey: 'Quarter', views, rows } })
    await flushPromises()
    expect(wrapper.findAll('#cv-TimesRow .sapUiCalItem')).toHaveLength(8)
    expect(wrapper.findAll('#eng-CalRow-AppsInt0 > .sapUiCalendarRowAppsSubInt').map(sub => sub.attributes('style'))).toEqual(Array.from({ length: 4 }).fill('width: 25%;'))
    await wrapper.setProps({ viewKey: 'DaysHours' })
    expect(wrapper.findAll('#cv-DatesRow .sapUiCalItem')).toHaveLength(7)
    const subs = wrapper.findAll('#eng-CalRow-AppsInt0 > .sapUiCalendarRowAppsSubInt')
    expect(subs).toHaveLength(24)
    expect(subs.flatMap((sub, hour) => sub.classes('sapUiCalendarRowAppsNoWork') ? [hour] : [])).toEqual([8, 12])
    // Built-in views keep sub-intervals off (PlanningCalendarView default).
    const builtIn = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows } })
    await flushPromises()
    expect(builtIn.find('.sapUiCalendarRowAppsSubInt').exists()).toBe(false)
  })
})

describe('sap.m.PlanningCalendar appointment drag & drop, resize and create (SAPUI5 1.153)', () => {
  it('computes the new positions like _calcNew*AppPos, _calcResizeNew*AppPos and _calcCreateNewApp*', () => {
    const rowStart = new Date(2026, 9, 20, 8, 30)
    const start = new Date(2026, 9, 20, 9, 10)
    const end = new Date(2026, 9, 20, 10, 10)
    // Hour: 15-minute placeholders counted from the full hour of the row start.
    expect(planningCalendarDropPosition('Hour', rowStart, start, end, 6)).toEqual({ startDate: new Date(2026, 9, 20, 9, 30), endDate: new Date(2026, 9, 20, 10, 30) })
    expect(planningCalendarResizePosition('Hour', rowStart, start, 9)).toEqual({ startDate: start, endDate: new Date(2026, 9, 20, 10, 30) })
    expect(planningCalendarResizePosition('Hour', rowStart, start, 0)).toEqual({ startDate: start, endDate: new Date(2026, 9, 20, 9, 25) })
    expect(planningCalendarCreatePosition('Hour', rowStart, 5, 2)).toEqual({ startDate: new Date(2026, 9, 20, 8, 30), endDate: new Date(2026, 9, 20, 9, 30) })
    // Day: the time of day is kept when moving; resize and create end on a midnight.
    const dayStart = new Date(2026, 9, 18)
    expect(planningCalendarDropPosition('Day', dayStart, start, end, 3)).toEqual({ startDate: new Date(2026, 9, 21, 9, 10), endDate: new Date(2026, 9, 21, 10, 10) })
    expect(planningCalendarResizePosition('Day', dayStart, start, 4)).toEqual({ startDate: start, endDate: new Date(2026, 9, 23) })
    expect(planningCalendarResizePosition('Day', dayStart, start, 0)).toEqual({ startDate: start, endDate: new Date(2026, 9, 21) })
    expect(planningCalendarCreatePosition('Day', dayStart, 1, 3)).toEqual({ startDate: new Date(2026, 9, 19), endDate: new Date(2026, 9, 22) })
    // Month: month steps, the end is the first of a month.
    const monthStart = new Date(2026, 8, 1)
    expect(planningCalendarDropPosition('Month', monthStart, start, end, 3)).toEqual({ startDate: new Date(2026, 11, 20, 9, 10), endDate: new Date(2026, 11, 20, 10, 10) })
    expect(planningCalendarResizePosition('Month', monthStart, start, 2)).toEqual({ startDate: start, endDate: new Date(2026, 11, 1) })
    // An end month before the start month becomes the month after the start (_monthsBetween compares months only).
    const november = new Date(2026, 10, 5)
    expect(planningCalendarResizePosition('Month', monthStart, november, 0)).toEqual({ startDate: november, endDate: new Date(2026, 11, 1) })
    expect(planningCalendarCreatePosition('Month', monthStart, 2, 0)).toEqual({ startDate: monthStart, endDate: new Date(2026, 11, 1) })
  })

  it('renders the PlanningCalendarRowTimeline overlay, placeholders and resize handles and fires the drop events', async () => {
    const meeting = { id: 'meeting', title: 'Team meeting', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 10) }
    const rows = [
      { id: 'ops', title: 'Operations', appointments: [meeting], enableAppointmentsDragAndDrop: true, enableAppointmentsResize: true, enableAppointmentsCreate: true },
      { id: 'dev', title: 'Development', appointments: [] },
    ]
    const wrapper = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows } })
    const apps = wrapper.get('#ops-CalRow-Apps')
    expect(apps.element.firstElementChild?.className).toBe('sapUiCalendarRowAppsOverlay')
    const placeholders = apps.findAll('.sapUiCalendarRowAppsPlaceholder')
    const intervalCount = apps.findAll('.sapUiCalendarRowAppsInt').length
    expect(placeholders).toHaveLength(intervalCount * 4)
    expect(placeholders[0]!.attributes('style')).toContain(`width: ${100 / (intervalCount * 4)}%`)
    expect(wrapper.find('#dev-CalRow-Apps .sapUiCalendarRowAppsOverlay').exists()).toBe(false)
    expect(wrapper.get('#meeting').attributes('draggable')).toBe('true')
    expect(wrapper.find('#meeting > .sapUiCalendarAppResizeHandle').exists()).toBe(true)
    expect(apps.get('.sapUiCalendarRowAppsInt').attributes('draggable')).toBe('true')

    // Move: placeholder 10 is 10:30; Ctrl copies.
    await wrapper.get('#meeting').trigger('mousedown')
    await wrapper.get('#meeting').trigger('dragstart')
    expect(apps.get('.sapUiCalendarRowAppsOverlay').classes()).toContain('sapUiCalendarRowAppsOverlayDragging')
    await placeholders[10]!.trigger('dragenter')
    expect(apps.get<HTMLElement>('.sapUiDnDIndicator').element.style.left).toBe(`${10 * (100 / placeholders.length)}%`)
    await placeholders[10]!.trigger('dragleave')
    expect(apps.find('.sapUiDnDIndicator').exists()).toBe(false)
    await placeholders[10]!.trigger('dragenter')
    await placeholders[10]!.trigger('drop', { ctrlKey: true })
    expect(wrapper.emitted('appointmentDrop')?.[0]?.[0]).toMatchObject({ parameters: { appointment: meeting, startDate: new Date(2026, 9, 20, 10, 30), endDate: new Date(2026, 9, 20, 11, 30), calendarRow: rows[0], copy: true } })
    expect(apps.get('.sapUiCalendarRowAppsOverlay').classes()).not.toContain('sapUiCalendarRowAppsOverlayDragging')
    expect(apps.find('.sapUiDnDIndicator').exists()).toBe(false)

    // Resize from the handle: the end moves to the end of placeholder 9 (10:30).
    await wrapper.get('#meeting > .sapUiCalendarAppResizeHandle').trigger('mousedown')
    await wrapper.get('#meeting').trigger('dragstart')
    await placeholders[9]!.trigger('dragenter')
    await placeholders[9]!.trigger('drop')
    expect(wrapper.emitted('appointmentResize')?.[0]?.[0]).toMatchObject({ parameters: { appointment: meeting, startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 10, 30), calendarRow: rows[0] } })

    // Create from an interval: the first entered placeholder is the start.
    const interval = apps.get('.sapUiCalendarRowAppsInt')
    await interval.trigger('mousedown')
    await interval.trigger('dragstart')
    await placeholders[1]!.trigger('dragenter')
    await placeholders[6]!.trigger('dragenter')
    await placeholders[6]!.trigger('drop')
    expect(wrapper.emitted('appointmentCreate')?.[0]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 20, 8, 15), endDate: new Date(2026, 9, 20, 9, 45), calendarRow: rows[0] } })
  })

  it('drops on another row only when appointmentDragEnter accepts it', async () => {
    const meeting = { id: 'meeting', title: 'Team meeting', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 10) }
    const rows = [
      { id: 'ops', title: 'Operations', appointments: [meeting], enableAppointmentsDragAndDrop: true },
      { id: 'dev', title: 'Development', appointments: [], enableAppointmentsDragAndDrop: true },
      { id: 'qa', title: 'Quality assurance', appointments: [], enableAppointmentsResize: true },
    ]
    const drop = (wrapper: ReturnType<typeof mount>) => wrapper.get('#meeting').trigger('dragstart').then(() => {
      const target = wrapper.findAll('#dev-CalRow-Apps .sapUiCalendarRowAppsPlaceholder')[4]!
      const over = new Event('dragover', { cancelable: true })
      target.element.dispatchEvent(over)
      return target.trigger('drop').then(() => over.defaultPrevented)
    })
    const plain = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows } })
    expect(await drop(plain)).toBe(false)
    expect(plain.emitted('appointmentDrop')).toBeUndefined()

    const onAppointmentDragEnter = vi.fn()
    const accepting = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows, onAppointmentDragEnter } })
    expect(await drop(accepting)).toBe(true)
    expect(onAppointmentDragEnter.mock.calls[0]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 20, 9), calendarRow: rows[1] } })
    expect(accepting.emitted('appointmentDrop')?.[0]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 20, 9), calendarRow: rows[1], copy: false } })

    const rejecting = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows, onAppointmentDragEnter: (event: { preventDefault?: () => void }) => event.preventDefault?.() } })
    expect(await drop(rejecting)).toBe(false)
    expect(rejecting.emitted('appointmentDrop')).toBeUndefined()

    let canDrop = false
    const onConditionalDragEnter = (event: { preventDefault?: () => void }) => {
      if (!canDrop)
        event.preventDefault?.()
    }
    const wrapper = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), viewKey: 'Hour', rows, onAppointmentDragEnter: onConditionalDragEnter } })
    await wrapper.get('#meeting').trigger('dragstart')
    const resizeOnly = wrapper.get('#qa-CalRow-Apps')
    expect(resizeOnly.get('.sapUiCalendarRowAppsOverlay').classes()).not.toContain('sapUiCalendarRowAppsOverlayDragging')
    await resizeOnly.get('.sapUiCalendarRowAppsPlaceholder').trigger('dragenter')
    await resizeOnly.get('.sapUiCalendarRowAppsPlaceholder').trigger('drop')
    expect(wrapper.emitted('appointmentDrop')).toBeUndefined()

    await wrapper.get('#meeting').trigger('dragstart')
    const target = wrapper.get('#dev-CalRow-Apps .sapUiCalendarRowAppsPlaceholder')
    await target.trigger('dragenter')
    expect(wrapper.find('.sapUiDnDIndicator').exists()).toBe(false)
    await target.trigger('dragleave')
    canDrop = true
    await target.trigger('dragenter')
    expect(wrapper.find('#dev-CalRow-Apps .sapUiDnDIndicator').exists()).toBe(true)
    await wrapper.get('#meeting').trigger('dragend')
    expect(wrapper.find('.sapUiDnDIndicator').exists()).toBe(false)
  })
})

describe('sap.m.PlanningCalendar OneMonth view on sizes S and M (SAPUI5 1.153 OneMonthDatesRow mode < 2)', () => {
  it('shows the month grid, lists the picked day per row and fires intervalSelect', async () => {
    const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapMPlanCal') ? 722 : 0
    })
    const rows = [
      { id: 'eng', title: 'Engineering', appointments: [
        { id: 'review', title: 'Planning review', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 11) },
        { id: 'short', title: 'Stand-up', startDate: new Date(2026, 9, 20, 8, 30), endDate: new Date(2026, 9, 20, 8, 45) },
        { id: 'long', title: 'Workshop', startDate: new Date(2026, 9, 20, 13), endDate: new Date(2026, 9, 20, 14, 30) },
        { id: 'trip', title: 'Trip', startDate: new Date(2026, 9, 19, 12), endDate: new Date(2026, 9, 21, 12) },
        { id: 'night', title: 'Release', startDate: new Date(2026, 9, 20, 22), endDate: new Date(2026, 9, 21, 2) },
      ] },
      { id: 'ops', title: 'Operations', appointments: [], noAppointmentsText: 'Nothing planned' },
    ]
    const wrapper = mount(Ui5PlanningCalendar, { attachTo: document.body, props: { id: 'pc', startDate: new Date(2026, 9, 20, 8), viewKey: 'OneMonth', rows } })
    await flushPromises()
    const grid = wrapper.get('#pc-OneMonthsRow')
    expect(grid.classes()).toEqual(['sapUiCalMonthView', 'sapUiCalNoWeekNum', 'sapMBarChild'])
    expect(grid.findAll('.sapUiCalWH').map(head => head.find('span').text())).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    // Six weeks from Sunday September 27; the first of the month (the shifted start date) is selected.
    const items = grid.findAll('.sapUiCalItem')
    expect(items).toHaveLength(42)
    expect(items[0]!.classes()).toEqual(['sapUiCalItem', 'sapUiCalWDay0', 'sapUiCalFirstWDay', 'sapUiCalItemOtherMonth', 'sapUiCalItemWeekEnd'])
    expect(items[0]!.attributes()).toMatchObject({ 'title': 'Non-Working Day', 'aria-disabled': 'true', 'tabindex': '0', 'data-sap-day': '20260927' })
    expect(wrapper.get('#pc-OneMonthsRow-20261001').classes()).toEqual(['sapUiCalItem', 'sapUiCalWDay4', 'sapUiCalItemSel'])
    expect(wrapper.get('#eng-CalRow-AppsInt1').classes()).toEqual(['sapUiCalendarRowAppsInt', 'sapUiCalendarMonthRowAppsS', 'sapUiCalendarRowAppsIntFirst', 'sapUiCalendarRowAppsIntLast'])
    expect(wrapper.get('#eng-CalRow .sapUiCalendarNoApps').text()).toBe('No Entries')
    expect(wrapper.get('#ops-CalRow .sapUiCalendarNoApps').text()).toBe('Nothing planned')

    // Other-month days are not selectable; a day of the month becomes the rows' day.
    await items[0]!.trigger('click')
    expect(wrapper.emitted('intervalSelect')).toBeUndefined()
    await wrapper.get('#pc-OneMonthsRow-20261020').trigger('click')
    expect(wrapper.emitted('intervalSelect')?.[0]?.[0]).toMatchObject({ parameters: { startDate: new Date(2026, 9, 20), endDate: new Date(2026, 9, 20, 23, 59, 59, 999), subInterval: false, row: undefined } })
    expect(wrapper.emitted('startDateChange')).toBeUndefined()
    expect(wrapper.get('#pc-OneMonthsRow-20261020').classes()).toContain('sapUiCalItemSel')
    expect(wrapper.get('#pc-OneMonthsRow-20261020').attributes('tabindex')).toBe('0')
    // CalendarAppointment._getComparer order (whole day first) and _getDateRangeIntersectionText.
    const list = wrapper.findAll('#eng-CalRow .sapUiCalendarAppContainer').map(container => [container.get('.sapUiCalendarApp').attributes('id'), container.get('.sapUiCalendarAppStart').text(), container.get('.sapUiCalendarAppEnd').text()])
    expect(list).toEqual([
      ['trip', 'All Day', ''],
      ['short', '08:30', '15 min'],
      ['review', '09:00', '2 hr'],
      ['long', '13:00', '1 hr, 30 min'],
      ['night', 'from', '22:00'],
    ])
    expect(wrapper.get('#review').attributes()).toMatchObject({ 'data-sap-level': '-1' })
    expect(wrapper.get('#review').attributes('style')).toBeUndefined()
    expect(wrapper.find('#eng-CalRow .sapUiCalendarNoApps').exists()).toBe(false)
    await wrapper.get('#pc-OneMonthsRow-20261021').trigger('click')
    expect(wrapper.findAll('#eng-CalRow .sapUiCalendarAppStart').map(start => start.text())).toEqual(['until', 'until'])
    width.mockRestore()
    wrapper.unmount()
  })
})
