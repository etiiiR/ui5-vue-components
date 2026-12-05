import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5PlanningCalendarAppointment } from './ui5PlanningCalendar'
import { h, shallowRef } from 'vue'
import Ui5PlanningCalendar from './Ui5PlanningCalendar.vue'
import Ui5RecurringCalendarAppointment from './Ui5RecurringCalendarAppointment.vue'

const meta = {
  title: 'sap.ui.unified/RecurringCalendarAppointment',
  component: Ui5RecurringCalendarAppointment,
} satisfies Meta<typeof Ui5RecurringCalendarAppointment>
export default meta
type Story = StoryObj<typeof meta>

export const PlanningCalendarSeries: Story = {
  args: { startDate: new Date(2026, 9, 23, 9), endDate: new Date(2026, 9, 23, 10), recurrenceType: 'Daily' },
  render: () => ({
    setup() {
      const selected = shallowRef('')
      const rows = [{
        id: 'logistics',
        title: 'Logistics',
        appointments: [{
          id: 'dispatch',
          title: 'Dispatch review',
          startDate: new Date(2026, 9, 23, 9),
          endDate: new Date(2026, 9, 23, 10),
          recurrenceType: 'Daily' as const,
          recurrenceEndDate: new Date(2026, 9, 28, 9),
        }, {
          id: 'inspection',
          title: 'Inspection',
          startDate: new Date(2026, 9, 23, 11),
          endDate: new Date(2026, 9, 23, 12),
          recurrenceType: 'Weekly' as const,
          recurrenceRule: { days: [1, 3, 5] },
        }],
      }]
      return () => [
        h(Ui5PlanningCalendar, {
          startDate: new Date(2026, 9, 23),
          viewKey: 'Day',
          rows,
          onAppointmentSelect: (event) => {
            const occurrence = (event.getParameter('appointment') as Ui5PlanningCalendarAppointment | undefined)?.occurrence
            if (occurrence)
              selected.value = `${occurrence.seriesId}: ${occurrence.startDate.toLocaleString()}`
          },
        }),
        h('p', { role: 'status' }, selected.value ? `Selected occurrence: ${selected.value}` : 'Select an occurrence to see its series and start time.'),
      ]
    },
  }),
}
