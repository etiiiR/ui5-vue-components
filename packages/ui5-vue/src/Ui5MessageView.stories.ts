import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Link from './Ui5Link.vue'
import Ui5MessageView from './Ui5MessageView.vue'

const meta = {
  title: 'sap.m/MessageView',
  component: Ui5MessageView,
  render: args => ({
    components: { Ui5MessageView },
    setup: () => ({ args }),
    template: '<div style="width:600px;max-width:100%;height:420px"><Ui5MessageView v-bind="args" /></div>',
  }),
  args: {
    groupItems: true,
    items: [
      { id: 'm1', type: 'Error', title: 'Product ID is required', subtitle: 'Product 3', description: 'Enter a product ID before saving.', groupName: 'Products' },
      { id: 'm2', type: 'Warning', title: 'Price is below the recommended range', subtitle: 'Product 5', description: 'Review the pricing policy.', groupName: 'Products' },
      { id: 'm3', type: 'Information', title: 'Draft saved', description: 'Your changes are saved as a draft.' },
    ],
  },
} satisfies Meta<typeof Ui5MessageView>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const SingleMessage: Story = { args: { groupItems: false, items: [{ id: 'single', type: 'Error', title: 'A detailed error', description: 'This opens directly in the details view.' }] } }

export const Empty: Story = { args: { items: [] } }
export const NoDetailsHeader: Story = { args: { showDetailsPageHeader: false, groupItems: false, items: [{ id: 'single', type: 'Error', title: 'A detailed error', description: 'This opens directly in the details view.' }] } }
export const ActiveTitle: Story = { args: { groupItems: false, items: [{ id: 'active', type: 'Error', title: 'Product ID is required', activeTitle: true, description: 'Enter a product ID before saving.' }, { id: 'saved', type: 'Success', title: 'Draft saved' }] } }
export const ScrollingMessages: Story = { args: { groupItems: false, items: Array.from({ length: 20 }, (_, index) => ({ id: `message-${index}`, type: index % 2 ? 'Warning' : 'Error', title: `Message ${index + 1}`, subtitle: `Product ${index + 1}`, description: 'Review the product before saving.' })) } }

export const LinkedMessage: Story = { args: { groupItems: false, items: [{ id: 'linked', type: 'Information', title: 'Review the documentation', description: 'Use this link for more details.', link: h(Ui5Link, { text: 'Documentation', href: 'https://example.com/docs', target: '_blank' }) }] } }
export const HeaderButton: Story = {
  args: { groupItems: false, items: [{ id: 'notice', type: 'Information', title: 'Review the message' }] },
  render: args => ({
    components: { Ui5MessageView, Ui5Button },
    setup: () => ({ args }),
    template: '<div style="width:600px;max-width:100%;height:420px"><Ui5MessageView v-bind="args"><template #headerButton><Ui5Button text="Clear messages" /></template></Ui5MessageView></div>',
  }),
}
export const LongMessage: Story = { args: { groupItems: false, items: [{ id: 'long', type: 'Warning', title: 'An exceptionally detailed message that should remain readable without losing any content. '.repeat(8) }] } }

export const Busy: Story = { args: { groupItems: false, busy: true, busyIndicatorDelay: 0 } }
export const Blocked: Story = { args: { groupItems: false, blocked: true } }
