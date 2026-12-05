import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5TimePickerSliders from './Ui5TimePickerSliders.vue'

const meta = {
  title: 'sap.m/TimePickerSliders',
  component: Ui5TimePickerSliders,
  args: { value: '09:30 AM', displayFormat: 'hh:mm a', minutesStep: 5, localeId: 'en-US', width: '20rem', height: '20rem' },
} satisfies Meta<typeof Ui5TimePickerSliders>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const TwentyFourHour: Story = {
  args: { value: '13:45', displayFormat: 'HH:mm', support2400: true },
}
export const Seconds: Story = {
  args: { value: '09:30:15 AM', displayFormat: 'hh:mm:ss a', secondsStep: 5 },
}

export const Styled: Story = {
  args: { width: '22rem', height: '22rem' },
  render: args => ({
    setup: () => () => h(Ui5TimePickerSliders, { ...args, class: 'p-8', style: { border: '1px solid #0057d2' } }),
  }),
}
