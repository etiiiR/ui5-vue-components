import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5Calendar from './Ui5Calendar.vue'

const meta = {
  title: 'sap.ui.unified/Calendar',
  component: Ui5Calendar,
  args: { locale: 'en-US', months: 1 },
  render: args => ({
    components: { Ui5Calendar },
    setup() {
      const value = ref<Date | null>(new Date(2026, 3, 15))
      return { args, value }
    },
    template: '<ui5-calendar v-bind="args" v-model="value" />',
  }),
} satisfies Meta<typeof Ui5Calendar>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = { args: { locale: 'en-US', months: 1 } }
export const Compact: Story = { decorators: [() => ({ template: '<div class="sapUiSizeCompact"><story /></div>' })] }
function calendarWithSelection(args: Record<string, unknown>, selectedDates: Array<{ startDate: Date, endDate?: Date | null }>) {
  return {
    components: { Ui5Calendar },
    setup() {
      const value = ref<Date | null>(new Date(2026, 3, 15))
      const ranges = ref(selectedDates)
      return { args, value, ranges }
    },
    template: '<ui5-calendar v-bind="args" v-model="value" v-model:selected-dates="ranges" />',
  }
}

export const DateRange: Story = {
  args: { intervalSelection: true },
  render: args => calendarWithSelection(args, [{ startDate: new Date(2026, 3, 12), endDate: new Date(2026, 3, 19) }]),
}
export const MultipleSelection: Story = {
  args: { singleSelection: false },
  render: args => calendarWithSelection(args, [12, 15, 22].map(day => ({ startDate: new Date(2026, 3, day) }))),
}
export const DisabledDates: Story = {
  args: {
    minDate: new Date(2026, 3, 10),
    maxDate: new Date(2026, 3, 28),
    disabledDates: [{ startDate: new Date(2026, 3, 18), endDate: new Date(2026, 3, 20) }],
  },
}
export const SpecialDates: Story = {
  args: {
    specialDates: [
      { startDate: new Date(2026, 3, 17), type: 'Type03', tooltip: 'Release date' },
      { startDate: new Date(2026, 3, 22), type: 'Type04', tooltip: 'Maintenance' },
    ],
  },
}
export const AlternateCalendar: Story = {
  args: { primaryCalendarType: 'Japanese', secondaryCalendarType: 'Gregorian' },
}
export const AlternateIslamicCalendar: Story = {
  args: { primaryCalendarType: 'Islamic', secondaryCalendarType: 'Gregorian' },
}
export const Today: Story = {
  args: { showCurrentDateButton: true },
  render: args => ({
    components: { Ui5Calendar },
    setup() {
      const value = ref<Date | null>(null)
      return { args, value }
    },
    template: '<ui5-calendar v-bind="args" v-model="value" />',
  }),
}
export const MultipleMonths: Story = { args: { months: 2, width: '40rem' } }
export const MultipleMonthsThree: Story = { args: { months: 3, width: '64rem' } }
export const MultipleMonthsFour: Story = { args: { months: 4 } }
export const MultipleMonthsThirteen: Story = { args: { months: 13 } }
export const CallerClassAndStyle: Story = {
  render: args => ({
    components: { Ui5Calendar },
    setup() {
      const value = ref<Date | null>(new Date(2026, 3, 15))
      return { args, value }
    },
    template: '<ui5-calendar v-bind="args" class="rounded-md calendar-caller-class" style="outline: 1px solid #aa0808; outline-offset: 1px" v-model="value" />',
  }),
}
