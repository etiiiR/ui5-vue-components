import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5PlanningCalendar from '../../packages/ui5-vue/src/Ui5PlanningCalendar.vue'
import { expandUi5CalendarAppointments } from '../../packages/ui5-vue/src/ui5RecurringCalendarAppointment'
import Ui5RecurringCalendarAppointment from '../../packages/ui5-vue/src/Ui5RecurringCalendarAppointment.vue'
import Ui5SinglePlanningCalendar from '../../packages/ui5-vue/src/Ui5SinglePlanningCalendar.vue'
import Ui5UnifiedCalendarRow from '../../packages/ui5-vue/src/Ui5UnifiedCalendarRow.vue'

const from = (day: number, hour = 0) => new Date(2026, 9, day, hour)
const daily = { id: 'review', title: 'Dispatch review', startDate: from(20, 9), endDate: from(20, 10), recurrenceType: 'Daily' as const }

describe('recurring calendar appointments', () => {
  it('keeps local start time and duration across a timezone transition', () => {
    const appointment = {
      ...daily,
      startDate: new Date('2026-10-24T07:00:00Z'),
      endDate: new Date('2026-10-24T08:00:00Z'),
      recurrenceEndDate: new Date('2026-10-26T08:00:00Z'),
      recurrenceTimezone: 'Europe/Zurich',
    }
    const results = expandUi5CalendarAppointments([appointment], new Date('2026-10-24T00:00:00Z'), new Date('2026-10-28T00:00:00Z'), () => 'review')
    expect(results.map(x => x.startDate.toISOString())).toEqual(['2026-10-24T07:00:00.000Z', '2026-10-25T08:00:00.000Z', '2026-10-26T08:00:00.000Z'])
    expect(results.map(x => x.endDate.getTime() - x.startDate.getTime())).toEqual([3600000, 3600000, 3600000])
    expect(new Set(results.map(x => x.id)).size).toBe(3)
  })

  it('handles weekly rules, monthly rules and appointments crossing the visible boundary', () => {
    const weekly = { ...daily, recurrenceType: 'Weekly' as const, recurrenceRule: { days: [2, 4] } }
    expect(expandUi5CalendarAppointments([weekly], from(21), from(28), () => 'weekly').map(x => x.startDate.getDate())).toEqual([22, 27])
    const monthly = { ...daily, recurrenceType: 'Monthly' as const, recurrenceRule: { dayOfMonth: 15 } }
    expect(expandUi5CalendarAppointments([monthly], from(21), new Date(2027, 0, 1), () => 'monthly').map(x => x.startDate.getMonth())).toEqual([10, 11])
    const overnight = { ...daily, startDate: from(20, 22), endDate: from(21, 2) }
    expect(expandUi5CalendarAppointments([overnight], from(21), from(21, 22), () => 'overnight').map(x => x.startDate)).toEqual([from(20, 22)])
  })

  it('renders independent occurrences and reports their series in a planning calendar selection', async () => {
    const wrapper = mount(Ui5PlanningCalendar, {
      props: { startDate: from(22), viewKey: 'Day', rows: [{ id: 'ops', title: 'Operations', appointments: [daily] }] },
    })
    try {
      const id = `review--occurrence-${from(22, 9).getTime()}`
      await wrapper.get(`[id="${id}"]`).trigger('click')
      expect(wrapper.emitted('appointmentSelect')?.[0]?.[0]).toMatchObject({ parameters: { appointment: { id, occurrence: { seriesId: 'review', startDate: from(22, 9) } } } })
      expect(wrapper.vm.getSelectedAppointments()[0]?.id).toBe(id)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('expands single planning calendar appointments and recurring row slot elements', async () => {
    const id = `review--occurrence-${from(22, 9).getTime()}`
    const single = mount(Ui5SinglePlanningCalendar, { props: { startDate: from(22), viewKey: 'Day', appointments: [daily] } })
    const row = mount(Ui5UnifiedCalendarRow, {
      props: { startDate: from(22, 8), intervals: 4 },
      slots: { default: () => h(Ui5RecurringCalendarAppointment, daily) },
    })
    try {
      await single.get(`[data-sap-ui-related="${id}"]`).trigger('click')
      expect(single.emitted('appointmentSelect')?.[0]?.[0]).toMatchObject({ parameters: { appointment: { occurrence: { seriesId: 'review', id } } } })
      await row.get(`[id="${id}"]`).trigger('click')
      expect(row.emitted('select')?.[0]?.[0]).toMatchObject({ appointmentId: id, occurrence: { seriesId: 'review', id } })
    }
    finally {
      single.unmount()
      row.unmount()
    }
  })
})
