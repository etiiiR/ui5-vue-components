import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5HarveyBallMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/HarveyBallMicroChart', component: Ui5HarveyBallMicroChart } satisfies Meta<typeof Ui5HarveyBallMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Service coverage',
    size: 'S',
    total: 20,
    totalLabel: '20 sites',
    items: [{ fraction: 15, fractionLabel: '15 live', color: 'Good' }, { fraction: 5, fractionLabel: '5 planned', color: 'Critical' }],
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Service coverage' }, () => h(Ui5HarveyBallMicroChart, args)),
  }),
}
