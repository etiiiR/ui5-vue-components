import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import Ui5CalendarDateInterval from './Ui5CalendarDateInterval.vue'

const meta = {
  title: 'sap.ui.unified/CalendarDateInterval',
  component: Ui5CalendarDateInterval,
} satisfies Meta<typeof Ui5CalendarDateInterval>
export default meta
type Story = StoryObj<typeof meta>

/** One row of seven days with day names and week numbers; previous / next move the interval by seven days. */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 700px' }, [h(Ui5CalendarDateInterval, { id: 'cdi', startDate: new Date(2026, 10, 25), days: 7, locale: 'en-US' })]),
}

export const NavigationBounds: Story = {
  render: () => ({
    setup() {
      const startDate = shallowRef(new Date(2026, 10, 20))
      const selected = shallowRef<Date>()
      return () => h('div', [
        h(Ui5CalendarDateInterval, {
          'startDate': startDate.value,
          'minDate': new Date(2026, 10, 20),
          'maxDate': new Date(2026, 11, 2),
          'disabledDates': [{ startDate: new Date(2026, 10, 25) }],
          'days': 7,
          'width': 'min(100%, 44rem)',
          'onUpdate:startDate': value => startDate.value = value,
          'onSelect': ({ date }) => selected.value = date,
        }),
        h('p', { role: 'status' }, `First day: ${startDate.value.toLocaleDateString()}. Selected: ${selected.value?.toLocaleDateString() ?? 'none'}.`),
      ])
    },
  }),
}
