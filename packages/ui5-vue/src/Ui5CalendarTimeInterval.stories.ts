import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import Ui5CalendarTimeInterval from './Ui5CalendarTimeInterval.vue'

const meta = {
  title: 'sap.ui.unified/CalendarTimeInterval',
  component: Ui5CalendarTimeInterval,
} satisfies Meta<typeof Ui5CalendarTimeInterval>
export default meta
type Story = StoryObj<typeof meta>

export const NavigationBounds: Story = {
  render: () => ({
    setup() {
      const hour = (value: number) => new Date(2026, 10, 25, value)
      const startDate = shallowRef(hour(8))
      const selected = shallowRef<Date>()
      const format = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
      return () => h('div', [
        h(Ui5CalendarTimeInterval, {
          'startDate': startDate.value,
          'minDate': hour(8),
          'maxDate': hour(13),
          'intervalMinutes': 30,
          'items': 8,
          'width': 'min(100%, 44rem)',
          'onUpdate:startDate': value => startDate.value = value,
          'onSelect': ({ date }) => selected.value = date,
        }),
        h('p', { role: 'status' }, `First slot: ${format.format(startDate.value)}. Selected: ${selected.value ? format.format(selected.value) : 'none'}.`),
      ])
    },
  }),
}
