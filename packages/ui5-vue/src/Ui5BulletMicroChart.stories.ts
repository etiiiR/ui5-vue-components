import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5BulletMicroChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/BulletMicroChart', component: Ui5BulletMicroChart } satisfies Meta<typeof Ui5BulletMicroChart>
export default meta
type Story = StoryObj<typeof meta>

export const InTable: Story = {
  args: {
    ariaLabel: 'Orders shipped',
    size: 'S',
    actual: { value: 83, color: 'Good' },
    targetValue: 95,
    forecastValue: 90,
    maxValue: 100,
    thresholds: [{ value: 55, color: 'Error' }, { value: 80, color: 'Critical' }, { value: 100, color: 'Good' }],
    actualValueLabel: '83 shipped',
    targetValueLabel: '95 target',
  },
  render: args => ({
    setup: () => () => h(MicroChartTableSample, { metric: 'Orders shipped' }, () => h(Ui5BulletMicroChart, args)),
  }),
}
