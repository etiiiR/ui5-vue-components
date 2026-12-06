import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ProcessFlow from './Ui5ProcessFlow.vue'

const meta = {
  title: 'sap.suite.ui.commons/ProcessFlow',
  component: Ui5ProcessFlow,
  args: {
    lanes: [
      { laneId: 'request', text: 'Request' },
      { laneId: 'review', text: 'Review' },
      { laneId: 'dispatch', text: 'Dispatch' },
    ],
    nodes: [
      { nodeId: 'created', laneId: 'request', title: 'Order created', state: 'Positive', children: ['reviewed'] },
      { nodeId: 'reviewed', laneId: 'review', title: 'Check inventory', state: 'Critical', children: [{ nodeId: 'sent', label: 'Available' }] },
      { nodeId: 'sent', laneId: 'dispatch', title: 'Ship order' },
    ],
    showLabels: true,
  },
} satisfies Meta<typeof Ui5ProcessFlow>

export default meta
type Story = StoryObj<typeof meta>
export const Overview: Story = {}
