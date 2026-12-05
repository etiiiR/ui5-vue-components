import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5InteractiveDonutChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/InteractiveDonutChart', component: Ui5InteractiveDonutChart } satisfies Meta<typeof Ui5InteractiveDonutChart>
export default meta
type Story = StoryObj<typeof meta>

export const SelectValues: Story = {
  args: {
    ariaLabel: 'Order allocation',
    segments: [
      { key: 'ready', label: 'Ready', value: 8, displayedValue: '8 orders', color: 'Good' },
      { key: 'transfer', label: 'Transfer', value: 4, displayedValue: '4 orders', color: 'Information' },
      { key: 'hold', label: 'On hold', value: 2, displayedValue: '2 orders', color: 'Critical' },
    ],
  },
  render: args => ({
    setup() {
      const selectedKeys = shallowRef<string[]>([])
      const selectionText = shallowRef('')
      return () => [
        h(MicroChartTableSample, { metric: 'Order allocation' }, () => h(Ui5InteractiveDonutChart, {
          ...args,
          'selectedKeys': selectedKeys.value,
          'onUpdate:selectedKeys': value => selectedKeys.value = value,
          'onSelectionChanged': event => selectionText.value = event.selectedItems.map(item => item.label).join(', '),
        })),
        h('p', { role: 'status' }, selectionText.value),
      ]
    },
  }),
}
