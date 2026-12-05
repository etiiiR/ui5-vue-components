import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5LineMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/LineMicroChart', component: Ui5LineMicroChart } satisfies Meta<typeof Ui5LineMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Response time',
    size: 'S',
    points: [{ x: 1, y: 16 }, { x: 2, y: 11 }, { x: 3, y: null }, { x: 4, y: 22 }, { x: 5, y: 18 }],
    threshold: 20,
    thresholdDisplayValue: '20 ms limit',
    showThresholdValue: true,
    showPoints: true,
    color: 'Information',
    leftBottomLabel: 'Mon',
    rightBottomLabel: 'Fri',
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Response time' }, () => h(Ui5LineMicroChart, args)),
  }),
}
