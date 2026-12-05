import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5GroupHeaderListItem from './Ui5GroupHeaderListItem.vue'
import Ui5List from './Ui5List.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'

const meta = {
  title: 'sap.m/GroupHeaderListItem',
  component: Ui5GroupHeaderListItem,
  args: { title: 'Hardware' },
} satisfies Meta<typeof Ui5GroupHeaderListItem>

export default meta
type Story = StoryObj<typeof meta>

function listStory(args: Record<string, unknown>, ...items: string[]) {
  return h('div', { style: 'padding:1rem' }, [h(Ui5List, { width: '24rem' }, { itemControls: () => [h(Ui5GroupHeaderListItem, args), ...items.map(title => h(Ui5StandardListItem, { title }))] })])
}

export const Basic: Story = { render: args => listStory(args) }
export const WithCount: Story = { args: { title: 'Hardware', count: '12 items' }, render: args => listStory(args) }
export const UpperCase: Story = { args: { title: 'Hardware', upperCase: true }, render: args => listStory(args) }
export const InList: Story = {
  args: { title: 'Hardware', count: '2' },
  render: args => listStory(args, 'Monitor', 'Keyboard'),
}
export const RightToLeftTitle: Story = { args: { title: 'الأجهزة', titleTextDirection: 'RTL' }, render: args => listStory(args) }
