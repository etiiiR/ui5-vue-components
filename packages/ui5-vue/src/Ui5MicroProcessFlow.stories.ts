import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5MicroProcessFlow from './Ui5MicroProcessFlow.vue'
import Ui5MicroProcessFlowItem from './Ui5MicroProcessFlowItem.vue'

const meta = {
  title: 'sap.suite.ui.commons/MicroProcessFlow',
  component: Ui5MicroProcessFlow,
  args: { ariaLabel: 'Delivery status' },
  render: args => ({
    setup: () => () => h(Ui5MicroProcessFlow, args, () => [
      h(Ui5MicroProcessFlowItem, { title: 'Received', state: 'Success' }),
      h(Ui5MicroProcessFlowItem, { title: 'In review', state: 'Warning', showIntermediary: true }),
      h(Ui5MicroProcessFlowItem, { title: 'Dispatched' }),
    ]),
  }),
} satisfies Meta<typeof Ui5MicroProcessFlow>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Scrolling: Story = { args: { renderType: 'Scrolling', width: '14rem' } }
