import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5StackedBarMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/StackedBarMicroChart', component: Ui5StackedBarMicroChart } satisfies Meta<typeof Ui5StackedBarMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Order status',
    size: 'S',
    bars: [{ label: 'Ready', value: 64, valueColor: 'Good' }, { label: 'Queued', value: 23, valueColor: 'Critical' }, { label: 'Blocked', value: 13, valueColor: 'Error' }],
    maxValue: 100,
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Order status' }, () => h(Ui5StackedBarMicroChart, args)),
  }),
}
