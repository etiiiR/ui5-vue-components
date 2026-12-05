import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import MicroChartTableSample from '../../../src/samples/MicroChartTableSample.vue'
import { Ui5InteractiveBarChart } from './index'

const meta = { title: 'sap.suite.ui.microchart/InteractiveBarChart', component: Ui5InteractiveBarChart } satisfies Meta<typeof Ui5InteractiveBarChart>
export default meta
type Story = StoryObj<typeof meta>

export const SelectValues: Story = {
  args: {
    ariaLabel: 'Inventory adjustments',
    bars: [
      { key: 'inbound', label: 'Inbound', value: 45, color: 'Good' },
      { key: 'outbound', label: 'Outbound', value: -23, color: 'Error' },
      { key: 'returns', label: 'Returns', value: 9, color: 'Critical' },
    ],
  },
  render: args => ({
    setup() {
      const selectedKeys = shallowRef<string[]>([])
      const selectionText = shallowRef('')
      return () => [
        h(MicroChartTableSample, { metric: 'Inventory adjustments' }, () => h(Ui5InteractiveBarChart, {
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
