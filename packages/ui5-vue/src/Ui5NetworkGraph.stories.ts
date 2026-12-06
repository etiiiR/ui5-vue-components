import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5NetworkGraph from './Ui5NetworkGraph.vue'

const meta = {
  title: 'sap.suite.ui.commons.networkgraph/Graph',
  component: Ui5NetworkGraph,
  args: {
    nodes: [
      { key: 'warehouse', title: 'Warehouse', status: 'Success' },
      { key: 'carrier', title: 'Carrier', description: 'In transit' },
      { key: 'customer', title: 'Customer' },
    ],
    lines: [
      { from: 'warehouse', to: 'carrier', labelName: 'Dispatch' },
      { from: 'carrier', to: 'customer', labelName: 'Delivery' },
    ],
    enableDragAndDrop: true,
  },
} satisfies Meta<typeof Ui5NetworkGraph>

export default meta
type Story = StoryObj<typeof meta>
export const Network: Story = {}
export const Vertical: Story = { args: { orientation: 'TopBottom' } }
