import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5DeltaMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/DeltaMicroChart', component: Ui5DeltaMicroChart } satisfies Meta<typeof Ui5DeltaMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Plan versus actual',
    size: 'S',
    title1: 'Actual',
    value1: 67,
    title2: 'Plan',
    value2: 75,
    deltaDisplayValue: '−8 orders',
    color: 'Error',
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Plan versus actual' }, () => h(Ui5DeltaMicroChart, args)),
  }),
}
