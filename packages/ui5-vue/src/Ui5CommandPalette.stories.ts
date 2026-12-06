import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5PaletteCommand } from './ui5CommandPalette'
import { defineAsyncComponent, h, ref } from 'vue'
import Ui5CommandPalette from './Ui5CommandPalette.vue'

const ExtensionsPurchaseOrderSample = defineAsyncComponent(() => import('../../../src/samples/ExtensionsPurchaseOrderSample.vue'))

const meta = {
  title: 'Extensions/CommandPalette',
  component: Ui5CommandPalette,
  tags: ['autodocs'],
  args: {
    commands: [
      { id: 'orders', label: 'Open purchase orders', group: 'Navigation', keywords: ['procurement', 'purchasing'] },
      { id: 'inbox', label: 'Open approval inbox', group: 'Navigation' },
      { id: 'create', label: 'Create a purchase order', description: 'Open the purchase order form', group: 'Actions' },
      { id: 'export', label: 'Export selected rows', group: 'Actions', disabled: true },
    ],
  },
} satisfies Meta<typeof Ui5CommandPalette>

export default meta
type Story = StoryObj<typeof meta>

export const Commands: Story = {
  render: args => ({
    setup() {
      const last = ref('')
      const execute = (command: Ui5PaletteCommand) => {
        last.value = command.label
      }
      return () => [
        h(Ui5CommandPalette, { ...args, onExecute: execute }),
        last.value ? h('p', { role: 'status' }, last.value) : null,
      ]
    },
  }),
}

export const PurchaseOrderReview: Story = {
  render: () => ({
    setup: () => () => h(ExtensionsPurchaseOrderSample),
  }),
}
