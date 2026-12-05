import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5ComparisonMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/ComparisonMicroChart', component: Ui5ComparisonMicroChart } satisfies Meta<typeof Ui5ComparisonMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Warehouse occupancy',
    size: 'S',
    data: [{ title: 'North', value: 72, color: 'Good' }, { title: 'Central', value: 95, color: 'Critical' }, { title: 'South', value: 43 }],
    maxValue: 100,
    scale: '%',
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Warehouse occupancy' }, () => h(Ui5ComparisonMicroChart, args)),
  }),
}
