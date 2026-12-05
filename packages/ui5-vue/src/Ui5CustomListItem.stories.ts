import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5CustomListItem from './Ui5CustomListItem.vue'
import Ui5List from './Ui5List.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.m/CustomListItem',
  component: Ui5CustomListItem,
  args: { type: 'Inactive' },
} satisfies Meta<typeof Ui5CustomListItem>

export default meta
type Story = StoryObj<typeof meta>

function listStory(args: Record<string, unknown>, content: string, listProps: Record<string, unknown> = {}) {
  return h('div', { style: 'padding:1rem' }, [h(Ui5List, { width: '24rem', ...listProps }, { itemControls: () => [h(Ui5CustomListItem, args, { default: () => h(Ui5Text, { text: content }) })] })])
}

export const Basic: Story = { render: args => listStory(args, 'Custom list item content') }
export const WithAccessibilityDescription: Story = {
  args: { accDescription: 'Order 4711 is ready for dispatch' },
  render: args => listStory(args, 'Order 4711'),
}
export const WithNavigation: Story = {
  args: { type: 'Navigation', navigated: true },
  render: args => listStory(args, 'Shipment ready'),
}
export const Active: Story = { args: { type: 'Active' }, render: args => listStory(args, 'Press me') }
export const Detail: Story = { args: { type: 'DetailAndActive', counter: 7 }, render: args => listStory(args, 'Edit details') }
export const Highlight: Story = { args: { highlight: 'Error', unread: true }, render: args => listStory(args, 'Failed delivery', { showUnread: true }) }
