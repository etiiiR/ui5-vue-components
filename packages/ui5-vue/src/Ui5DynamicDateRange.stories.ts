import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5DynamicDateRange from './Ui5DynamicDateRange.vue'

const meta = {
  title: 'sap.m/DynamicDateRange',
  component: Ui5DynamicDateRange,
  args: {
    placeholder: 'Select date range',
    options: [
      { key: 'TODAY', text: 'Today', group: 'Relative' },
      { key: 'YESTERDAY', text: 'Yesterday', group: 'Relative' },
      { key: 'LASTDAYS', text: 'Last days', group: 'Relative', values: [7] },
      { key: 'DATERANGE', text: 'Date range', group: 'Specific' },
    ],
  },
} satisfies Meta<typeof Ui5DynamicDateRange>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const ErrorState: Story = { args: { valueState: 'Error', valueStateText: 'Select a valid period' } }
export const MonthOptions: Story = { args: { options: [], standardOptions: ['SPECIFICMONTH', 'SPECIFICMONTHINYEAR'] } }
export const StandardOptions: Story = { args: { options: [], standardOptions: ['TODAY', 'YESTERDAY', 'LASTDAYS', 'DATERANGE'] } }
