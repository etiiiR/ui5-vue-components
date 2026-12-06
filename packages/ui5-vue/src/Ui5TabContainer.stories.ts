import type { Meta, StoryObj } from '@storybook/vue3'
import Ui5TabContainer from './Ui5TabContainer.vue'

const meta = {
  title: 'sap.m/TabContainer',
  component: Ui5TabContainer,
  args: {
    showAddNewButton: true,
    items: [
      {
        key: 'orders',
        name: 'Orders',
        additionalText: '4',
        content: 'Orders content',
      },
      {
        key: 'customers',
        name: 'Customers',
        modified: true,
        content: 'Customers content',
      },
      { key: 'products', name: 'Products', content: 'Products content' },
    ],
  },
} satisfies Meta<typeof Ui5TabContainer>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  decorators: [story => ({ components: { story }, template: '<div style="height: 24rem"><story /></div>' })],
}
export const Compact: Story = {
  decorators: [
    story => ({
      components: { story },
      template:
        '<div class="sapUiSizeCompact" style="height: 24rem"><story /></div>',
    }),
  ],
}
