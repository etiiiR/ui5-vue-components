import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5MessagePopover from './Ui5MessagePopover.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/MessagePopover',
  component: Ui5MessagePopover,
  render: args => ({
    components: { Ui5Button, Ui5MessagePopover },
    setup: () => ({ args }),
    template: '<div style="height:24rem;padding:2rem"><Ui5Button id="message-popover-opener" text="Show messages" @press="$refs.messages.openBy(\'message-popover-opener\')"/><Ui5MessagePopover ref="messages" v-bind="args" :open-by="\'message-popover-opener\'"/></div>',
  }),
  args: {
    items: [
      { id: 'required', type: 'Error', title: 'Product ID is required', subtitle: 'Product 3', description: 'Enter a product ID before saving.' },
      { id: 'price', type: 'Warning', title: 'Price is below the recommended range', subtitle: 'Product 5', description: 'Review the pricing policy.' },
      { id: 'saved', type: 'Information', title: 'Draft saved', description: 'Your changes are saved as a draft.' },
    ],
  },
} satisfies Meta<typeof Ui5MessagePopover>
export default meta
type Story = StoryObj<typeof meta>
export const Closed: Story = {}
export const Open: Story = { args: { open: true, openBy: 'message-popover-opener' } }
export const Grouped: Story = { args: { open: true, groupItems: true, items: [{ id: 'a', type: 'Error', title: 'First error', groupName: 'Input' }, { id: 'b', type: 'Warning', title: 'Second issue', groupName: 'Input' }] } }

export const InitiallyCollapsed: Story = { args: { open: true, initiallyExpanded: false } }
export const SingleMessage: Story = { args: { open: true, items: [{ id: 'single', type: 'Error', title: 'Product ID is required', subtitle: 'Product 3', description: 'Enter a product ID before saving.' }] } }
export const ActiveTitle: Story = { args: { open: true, items: [{ id: 'active', type: 'Error', title: 'Product ID is required', activeTitle: true, description: 'Enter a product ID before saving.' }, { id: 'saved', type: 'Success', title: 'Draft saved' }] } }
export const ScrollingMessages: Story = { args: { open: true, items: Array.from({ length: 20 }, (_, index) => ({ id: `message-${index}`, type: index % 2 ? 'Warning' : 'Error', title: `Message ${index + 1}`, subtitle: `Product ${index + 1}`, description: 'Review the product before saving.' })) } }

export const Styled: Story = {
  render: args => ({
    setup: () => () => h(Ui5MessagePopover, { ...args, open: true, openBy: 'message-popover-opener', class: 'p-8', style: { border: '1px solid #0057d2' } }),
  }),
}
