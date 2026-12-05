import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Input from './Ui5Input.vue'
import Ui5InputListItem from './Ui5InputListItem.vue'
import Ui5List from './Ui5List.vue'
import Ui5ListItemAction from './Ui5ListItemAction.vue'
import Ui5Switch from './Ui5Switch.vue'

const meta = {
  title: 'sap.m/InputListItem',
  component: Ui5InputListItem,
  args: { label: 'Product Name' },
} satisfies Meta<typeof Ui5InputListItem>

export default meta
type Story = StoryObj<typeof meta>

function listStory(child: ReturnType<typeof h>, args: Record<string, unknown> = {}, actions?: () => ReturnType<typeof h>) {
  return h('div', { style: 'padding:1rem' }, [h(Ui5List, { width: '28rem' }, { itemControls: () => [h(Ui5InputListItem, args, actions ? { default: () => child, actions } : { default: () => child })] })])
}

export const Basic: Story = {
  args: { label: 'Product Name' },
  render: args => listStory(h(Ui5Input, { id: 'input-list-item-product', value: 'Notebook' }), args),
}

export const SmallControl: Story = {
  args: { label: 'Active', contentSize: 'S' },
  render: args => listStory(h(Ui5Switch, { id: 'input-list-item-active', state: true }), args),
}

export const LargeContent: Story = {
  args: { label: 'Comment', contentSize: 'L' },
  render: args => listStory(h(Ui5Input, { id: 'input-list-item-comment', value: 'Deliver to the back entrance' }), args),
}

export const Navigation: Story = {
  args: { label: 'Quantity', type: 'Navigation', counter: 3, highlight: 'Warning' },
  render: args => listStory(h(Ui5Input, { id: 'input-list-item-quantity', value: '5' }), args),
}

export const WithActions: Story = {
  render: args => listStory(h(Ui5Input, { id: 'input-list-item-actions', value: 'Notebook' }), args, () => h(Ui5ListItemAction, { id: 'input-list-item-more', icon: 'sap-icon://overflow', text: 'More actions' })),
}
