import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5InteractiveLineChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/InteractiveLineChart', component: Ui5InteractiveLineChart } satisfies Meta<typeof Ui5InteractiveLineChart>
export default meta
type Story = StoryObj<typeof meta>

export const SelectValues: Story = {
  args: {
    ariaLabel: 'Weekly throughput',
    points: [
      { key: 'mon', label: 'Mon', secondaryLabel: 'Week 14', value: 12 },
      { key: 'tue', label: 'Tue', secondaryLabel: 'Week 14', value: 22 },
      { key: 'wed', label: 'Wed', secondaryLabel: 'Week 14', value: 19 },
      { key: 'thu', label: 'Thu', secondaryLabel: 'Week 14', value: 29 },
    ],
  },
  render: args => ({
    setup() {
      const selectedKeys = shallowRef<string[]>([])
      const selectionText = shallowRef('')
      return () => [
        h(MicroChartTableSample, { metric: 'Weekly throughput' }, () => h(Ui5InteractiveLineChart, {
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
