import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ImportResult } from './ui5ImportMapper'
import { h, ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ImportMapper from './Ui5ImportMapper.vue'

const meta = {
  title: 'Extensions/ImportMapper',
  component: Ui5ImportMapper,
  tags: ['autodocs'],
  args: {
    title: 'Import stock adjustments',
    fields: [
      { key: 'sku', label: 'SKU', required: true },
      { key: 'quantity', label: 'Quantity', type: 'number', required: true },
      { key: 'available', label: 'Available', type: 'boolean' },
    ],
    matchField: 'sku',
    existingRows: [{ sku: 'CTN-104', quantity: 34, available: true }],
  },
} satisfies Meta<typeof Ui5ImportMapper>

export default meta
type Story = StoryObj<typeof meta>

export const StockAdjustments: Story = {
  render: args => ({
    setup() {
      const mapper = ref<InstanceType<typeof Ui5ImportMapper>>()
      const summary = ref('')
      const confirm = (result: Ui5ImportResult) => {
        summary.value = `Prepared ${result.rows.length} rows from ${result.fileName}.`
      }
      return () => [
        h(Ui5Button, {
          text: 'Load sample CSV',
          onPress: () => mapper.value?.loadText('SKU,Quantity,Available\nCTN-104,40,yes\nBAG-218,52,no\nLBL-310,invalid,yes', 'stock-adjustments.csv'),
        }),
        h(Ui5ImportMapper, { ...args, ref: mapper, onImport: confirm }),
        summary.value ? h('p', { role: 'status' }, summary.value) : null,
      ]
    },
  }),
}
