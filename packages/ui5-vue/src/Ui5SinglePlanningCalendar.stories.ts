import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5SinglePlanningCalendar from './Ui5SinglePlanningCalendar.vue'

const meta = {
  title: 'sap.m/SinglePlanningCalendar',
  component: Ui5SinglePlanningCalendar,
  args: {
    title: 'Engineering team',
    startDate: new Date(2026, 9, 19),
    viewKey: 'Week',
    appointments: [
      { id: 'sprint-planning', title: 'Sprint planning', startDate: new Date(2026, 9, 19, 9), endDate: new Date(2026, 9, 19, 10, 30) },
      { id: 'design-review', title: 'Design review', startDate: new Date(2026, 9, 21, 13), endDate: new Date(2026, 9, 21, 14) },
      { id: 'pairing', title: 'Pairing', type: 'Type05', startDate: new Date(2026, 9, 19, 10), endDate: new Date(2026, 9, 19, 11) },
      { id: 'offsite', title: 'Team offsite', type: 'Type08', startDate: new Date(2026, 9, 22), endDate: new Date(2026, 9, 24) },
    ],
  },
} satisfies Meta<typeof Ui5SinglePlanningCalendar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Empty: Story = { args: { appointments: [] } }
export const Month: Story = { args: { viewKey: 'Month' } }
export const NonWorking: Story = {
  args: {
    fullDay: true,
    startHour: 8,
    endHour: 18,
    specialDates: [{ startDate: new Date(2026, 9, 21), type: 'NonWorking' }, { startDate: new Date(2026, 9, 24), type: 'Working' }],
  },
}
export const NonWorkingPeriods: Story = {
  args: {
    nonWorkingPeriods: [
      { date: new Date(2026, 9, 19), timeRange: { start: '12:00', end: '13:30' } },
      { date: new Date(2026, 9, 20), timeRange: { start: '17:30', end: '18:15' }, recurrenceType: 'Daily', recurrenceEndDate: new Date(2026, 9, 22) },
    ],
  },
}
export const DragAndDrop: Story = { args: { enableAppointmentsDragAndDrop: true, enableAppointmentsResize: true, enableAppointmentsCreate: true } }
