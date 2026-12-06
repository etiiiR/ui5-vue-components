import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5PlanningCalendarAppointment, Ui5PlanningCalendarEvent, Ui5PlanningCalendarRow } from './ui5PlanningCalendar'
import { ref, watch } from 'vue'
import Ui5PlanningCalendar from './Ui5PlanningCalendar.vue'

const meta = {
  title: 'sap.m/PlanningCalendar',
  component: Ui5PlanningCalendar,
  args: {
    startDate: new Date(2026, 9, 20, 8),
    viewKey: 'Hour',
    rows: [
      { id: 'engineering', title: 'Engineering', text: 'Platform team', appointments: [{ id: 'planning-review', title: 'Planning review', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 11) }] },
      { id: 'support', title: 'Customer support', text: 'Europe', appointments: [{ id: 'handover', title: 'Shift handover', text: 'Team sync', startDate: new Date(2026, 9, 20, 13), endDate: new Date(2026, 9, 20, 14) }] },
    ],
  },
} satisfies Meta<typeof Ui5PlanningCalendar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Empty: Story = { args: { rows: [] } }
export const Week: Story = { args: { viewKey: 'Week' } }
export const MultiSelection: Story = { args: { singleSelection: false } }
export const StickyHeader: Story = {
  args: {
    stickyHeader: true,
    rows: Array.from({ length: 20 }, (_, index) => ({ id: `row-${index}`, title: `Employee ${index + 1}`, text: 'Team', appointments: [{ id: `app-${index}`, title: 'Meeting', startDate: new Date(2026, 9, 20, 9 + (index % 6)), endDate: new Date(2026, 9, 20, 10 + (index % 6)) }] })),
  },
}
export const NonWorkingAndIntervalHeaders: Story = {
  args: {
    rows: [
      { id: 'engineering', title: 'Engineering', text: 'Platform team', nonWorkingHours: [8, 12, 18, 19], intervalHeaders: [{ id: 'release-day', title: 'Release window', type: 'Type06', startDate: new Date(2026, 9, 20, 13), endDate: new Date(2026, 9, 20, 16) }], appointments: [{ id: 'planning-review', title: 'Planning review', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 11) }] },
      { id: 'support', title: 'Customer support', text: 'Europe', nonWorkingHours: [8, 9], appointments: [{ id: 'handover', title: 'Shift handover', text: 'Team sync', startDate: new Date(2026, 9, 20, 13), endDate: new Date(2026, 9, 20, 14) }] },
    ],
  },
}
export const NonWorkingPeriods: Story = {
  args: {
    rows: [
      { id: 'engineering', title: 'Engineering', text: 'Platform team', nonWorkingPeriods: [{ date: new Date(2026, 9, 20), timeRange: { start: '12:00', end: '13:30' } }, { date: new Date(2026, 9, 20), timeRange: { start: '09:15', end: '09:45' } }], appointments: [{ id: 'planning-review', title: 'Planning review', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 11) }] },
      { id: 'support', title: 'Customer support', text: 'Europe', appointments: [{ id: 'handover', title: 'Shift handover', text: 'Team sync', startDate: new Date(2026, 9, 20, 13), endDate: new Date(2026, 9, 20, 14) }] },
    ],
  },
}
export const SubIntervals: Story = {
  args: {
    viewKey: 'QuarterHours',
    views: [
      { key: 'QuarterHours', intervalType: 'Hour', description: 'Quarter hours', intervalsS: 4, intervalsM: 6, intervalsL: 8, showSubIntervals: true },
      { key: 'DaysWithHours', intervalType: 'Day', description: 'Days with hours', intervalsS: 3, intervalsM: 5, intervalsL: 7, showSubIntervals: true },
    ],
    rows: [
      { id: 'engineering', title: 'Engineering', text: 'Platform team', nonWorkingHours: [8, 12], appointments: [{ id: 'planning-review', title: 'Planning review', startDate: new Date(2026, 9, 20, 9), endDate: new Date(2026, 9, 20, 11) }] },
    ],
  },
}
export const SubIntervalsDays: Story = { args: { ...SubIntervals.args, viewKey: 'DaysWithHours' } }
export const DragAndDrop: Story = {
  args: {
    rows: meta.args.rows.map(row => ({ ...row, enableAppointmentsDragAndDrop: true, enableAppointmentsResize: true, enableAppointmentsCreate: true })),
  },
  render: args => ({
    components: { Ui5PlanningCalendar },
    setup() {
      const rows = ref<Ui5PlanningCalendarRow[]>(args.rows ?? [])
      watch(() => args.rows, value => rows.value = value ?? [])
      let nextId = 0

      function updateAppointment(event: Ui5PlanningCalendarEvent) {
        const { appointment, calendarRow, startDate, endDate, copy } = event.getParameters() as {
          appointment?: Ui5PlanningCalendarAppointment
          calendarRow: Ui5PlanningCalendarRow
          startDate: Date
          endDate: Date
          copy?: boolean
        }
        const updated = appointment && !copy
          ? { ...appointment, startDate, endDate }
          : { ...appointment, id: `appointment-${++nextId}`, title: appointment?.title ?? 'New appointment', startDate, endDate }
        rows.value = rows.value.map((row) => {
          const appointments = row.appointments ?? []
          const source = appointment && appointments.includes(appointment)
          if (row === calendarRow) {
            return {
              ...row,
              appointments: source && !copy ? appointments.map(item => item === appointment ? updated : item) : [...appointments, updated],
            }
          }
          return source && !copy ? { ...row, appointments: appointments.filter(item => item !== appointment) } : row
        })
      }

      // Registering the listener allows moves between rows with drag and drop enabled.
      function allowDrop() {}

      return { args, rows, updateAppointment, allowDrop }
    },
    template: `
      <Ui5PlanningCalendar
        v-bind="args"
        v-model:rows="rows"
        @appointment-drag-enter="allowDrop"
        @appointment-drop="updateAppointment"
        @appointment-resize="updateAppointment"
        @appointment-create="updateAppointment"
      />
    `,
  }),
}
/** OneMonth on size M: the month grid picks the day the rows list (SAPUI5 OneMonthDatesRow mode 1). */
export const OneMonthSmall: Story = {
  args: { viewKey: 'OneMonth' },
  decorators: [() => ({ template: '<div style="width: 722px"><story /></div>' })],
}
