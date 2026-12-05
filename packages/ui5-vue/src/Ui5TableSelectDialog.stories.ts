import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5TableSelectDialog from './Ui5TableSelectDialog.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/TableSelectDialog',
  component: Ui5TableSelectDialog,
  args: {
    title: 'Select products',
    columns: [
      { key: 'name', label: 'Product', width: '45%' },
      { key: 'category', label: 'Category', width: '30%' },
      { key: 'price', label: 'Price', align: 'End' },
    ],
    items: [
      { id: 'keyboard', name: 'Keyboard', category: 'Accessories', price: '49.00 EUR' },
      { id: 'mouse', name: 'Mouse', category: 'Accessories', price: '19.00 EUR' },
      { id: 'monitor', name: 'Monitor', category: 'Displays', price: '249.00 EUR' },
    ],
  },
} satisfies Meta<typeof Ui5TableSelectDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: { open: true } }
export const MultiSelect: Story = { args: { open: true, multiSelect: true } }
export const ClearAndRemember: Story = { args: { open: true, multiSelect: true, showClearButton: true, rememberSelections: true, selectedKeys: ['keyboard'], confirmButtonText: 'Apply' } }
export const Busy: Story = { args: { open: true, busy: true, busyIndicatorDelay: 0 } }
export const Growing: Story = {
  args: {
    open: true,
    growing: true,
    growingThreshold: 10,
    items: Array.from({ length: 25 }, (_, index) => ({ id: `product-${index + 1}`, name: `Product ${index + 1}`, category: index % 2 ? 'Accessories' : 'Hardware', price: `${(index + 1) * 10}.00 EUR` })),
  },
}
export const FocusRestoreProbe: Story = {
  render: args => ({
    components: { Ui5TableSelectDialog },
    setup() {
      return { args, open: ref(false), cancelCount: ref(0) }
    },
    template: `<div><button id="table-select-dialog-launch" @click="open = true">Open product selector</button><ui5-table-select-dialog v-bind="args" id="table-select-dialog-focus" initial-focus="SearchField" v-model:open="open" @cancel="cancelCount++" /><output id="table-select-dialog-cancel-count" :data-count="cancelCount">{{ cancelCount }}</output></div>`,
  }),
}
