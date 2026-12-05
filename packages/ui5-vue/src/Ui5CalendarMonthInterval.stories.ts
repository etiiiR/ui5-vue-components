import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import Ui5CalendarMonthInterval from './Ui5CalendarMonthInterval.vue'
import Ui5CalendarTimeInterval from './Ui5CalendarTimeInterval.vue'

const meta = {
  title: 'sap.ui.unified/CalendarMonthInterval',
  component: Ui5CalendarMonthInterval,
} satisfies Meta<typeof Ui5CalendarMonthInterval>
export default meta
type Story = StoryObj<typeof meta>

/** Six months in one row with the year range in the header. */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 700px' }, [h(Ui5CalendarMonthInterval, { id: 'cmi', startDate: new Date(2026, 10, 25), months: 6, locale: 'en-US' })]),
}
/** Six hourly slots; the first slot and every day-period change show AM/PM. */
export const TimeInterval: Story = {
  render: () => () => h('div', { style: 'width: 700px' }, [h(Ui5CalendarTimeInterval, { id: 'cti', startDate: new Date(2026, 10, 25, 9, 0), items: 6, intervalMinutes: 60, locale: 'en-US' })]),
}

export const NavigationBounds: Story = {
  render: () => ({
    setup() {
      const startDate = shallowRef(new Date(2026, 8, 1))
      const selected = shallowRef<Date>()
      const format = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
      return () => h('div', [
        h(Ui5CalendarMonthInterval, {
          'startDate': startDate.value,
          'minDate': new Date(2026, 8, 1),
          'maxDate': new Date(2027, 1, 28),
          'months': 4,
          'width': 'min(100%, 44rem)',
          'onUpdate:startDate': value => startDate.value = value,
          'onSelect': ({ date }) => selected.value = date,
        }),
        h('p', { role: 'status' }, `First month: ${format.format(startDate.value)}. Selected: ${selected.value ? format.format(selected.value) : 'none'}.`),
      ])
    },
  }),
}
