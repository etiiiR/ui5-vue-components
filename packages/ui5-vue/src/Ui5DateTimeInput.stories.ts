import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5DateTimeInput from './Ui5DateTimeInput.vue'

const meta = {
  title: 'sap.m/DateTimeInput',
  component: Ui5DateTimeInput,
} satisfies Meta<typeof Ui5DateTimeInput>
export default meta
type Story = StoryObj<typeof meta>

const date = new Date(2026, 10, 25, 14, 30)
function input(type: 'Date' | 'Time' | 'DateTime') {
  return () => () => h('div', { style: 'width: 300px' }, [h(Ui5DateTimeInput, { id: `dti-${type}`, type, dateValue: date })])
}

/** Deprecated in SAPUI5 (use DatePicker, TimePicker or DateTimePicker): a wrapper around the picker of its type. */
export const Date_: Story = { render: input('Date') }
export const Time: Story = { render: input('Time') }
export const DateTime: Story = { render: input('DateTime') }
