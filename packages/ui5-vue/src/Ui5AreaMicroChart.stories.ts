import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5AreaMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/AreaMicroChart', component: Ui5AreaMicroChart } satisfies Meta<typeof Ui5AreaMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Network traffic',
    size: 'S',
    chart: { title: 'Actual', color: 'Good', points: [{ x: 1, y: 16 }, { x: 2, y: 23 }, { x: 3, y: 19 }, { x: 4, y: 37 }] },
    target: { title: 'Target', points: [{ x: 1, y: 30 }, { x: 4, y: 30 }] },
    firstXLabel: { label: 'Mon' },
    lastXLabel: { label: 'Thu' },
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Network traffic' }, () => h(Ui5AreaMicroChart, args)),
  }),
}
