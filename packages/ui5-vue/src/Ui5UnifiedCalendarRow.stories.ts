import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import Ui5CalendarAppointment from './Ui5CalendarAppointment.vue'
import Ui5UnifiedCalendarRow from './Ui5UnifiedCalendarRow.vue'

const meta = {
  title: 'sap.ui.unified/CalendarRow',
  component: Ui5UnifiedCalendarRow,
} satisfies Meta<typeof Ui5UnifiedCalendarRow>
export default meta
type Story = StoryObj<typeof meta>

/** Six hourly intervals with two overlapping appointments (stacked into levels). */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 900px' }, [h(Ui5UnifiedCalendarRow, { id: 'cr', startDate: new Date(2026, 10, 25, 8, 0), intervals: 6, intervalType: 'Hour' }, () => [
    h(Ui5CalendarAppointment, { id: 'cr-a1', startDate: new Date(2026, 10, 25, 9, 0), endDate: new Date(2026, 10, 25, 11, 0), title: 'Meeting', text: 'Room 1', type: 'Type01' }),
    h(Ui5CalendarAppointment, { id: 'cr-a2', startDate: new Date(2026, 10, 25, 10, 0), endDate: new Date(2026, 10, 25, 12, 0), title: 'Review', type: 'Type05' }),
  ])]),
}

export const OverlapAndNonworkingHours: Story = {
  render: () => ({
    setup() {
      const selected = shallowRef('')
      const hour = (value: number) => new Date(2026, 10, 25, value)
      return () => h('div', [
        h(Ui5UnifiedCalendarRow, {
          startDate: hour(8),
          intervals: 8,
          intervalType: 'Hour',
          nonWorkingHours: [8, 12, 15],
          width: 'min(100%, 56rem)',
          appointments: [
            { id: 'pickup', startDate: hour(9), endDate: hour(11), title: 'Pickup window', type: 'Type01' },
            { id: 'inspection', startDate: hour(10), endDate: hour(12), title: 'Inspection', type: 'Type05' },
            { id: 'handoff', startDate: hour(13), endDate: hour(15), title: 'Handoff', type: 'Type08' },
          ],
          onSelect: ({ appointmentId }) => selected.value = appointmentId,
        }),
        h('p', { role: 'status' }, selected.value ? `Selected appointment: ${selected.value}` : 'Shaded intervals are nonworking hours.'),
      ])
    },
  }),
}
