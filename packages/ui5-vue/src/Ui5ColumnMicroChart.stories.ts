import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5ColumnMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/ColumnMicroChart', component: Ui5ColumnMicroChart } satisfies Meta<typeof Ui5ColumnMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Inventory variance',
    size: 'S',
    columns: [{ label: 'A', value: -8, color: 'Error' }, { label: 'B', value: 13, color: 'Good' }, { label: 'C', value: 19, color: 'Good' }, { label: 'D', value: 6, color: 'Critical' }],
    allowColumnLabels: true,
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Inventory variance' }, () => h(Ui5ColumnMicroChart, args)),
  }),
}
