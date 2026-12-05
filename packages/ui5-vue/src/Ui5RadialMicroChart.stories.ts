import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5RadialMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/RadialMicroChart', component: Ui5RadialMicroChart } satisfies Meta<typeof Ui5RadialMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Capacity used',
    size: 'S',
    fraction: 74,
    total: 100,
    valueColor: 'Critical',
    alignContent: 'Center',
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Capacity used' }, () => h(Ui5RadialMicroChart, args)),
  }),
}
