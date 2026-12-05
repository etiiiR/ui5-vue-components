import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5TimePicker from './Ui5TimePicker.vue'

const meta = {
  title: 'sap.m/TimePicker',
  component: Ui5TimePicker,
  args: { modelValue: '09:30', displayFormat: 'HH:mm', localeId: 'de-DE', width: '20rem' },
  decorators: [() => ({ template: '<div style="padding:16px"><story /></div>' })],
} satisfies Meta<typeof Ui5TimePicker>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Disabled: Story = { args: { enabled: false } }
export const TwelveHour: Story = { args: { modelValue: '09:30 AM', displayFormat: 'hh:mm a', localeId: 'en-US' } }
export const ReadOnly: Story = { args: { editable: false } }
export const ValueStateError: Story = { args: { valueState: 'Error' } }
export const ValueStateWarning: Story = { args: { valueState: 'Warning' } }
