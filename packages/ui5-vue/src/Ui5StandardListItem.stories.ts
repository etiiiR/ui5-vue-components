import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5ListItemAction from './Ui5ListItemAction.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'

const meta = {
  title: 'sap.m/StandardListItem',
  component: Ui5StandardListItem,
  args: { title: 'Project documentation', description: 'Updated 5 minutes ago' },
} satisfies Meta<typeof Ui5StandardListItem>

export default meta
type Story = StoryObj<typeof meta>

function listStory(args: Record<string, unknown>) {
  return h('ul', {
    class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl',
    style: 'width:24rem;margin:0;padding:0;list-style:none',
  }, [h(Ui5StandardListItem, args)])
}

export const Basic: Story = { render: args => listStory(args) }
export const WithInfo: Story = { args: { title: 'Purchase order', description: 'Awaiting approval', icon: 'sap-icon://cart', info: 'In review', infoState: 'Warning' }, render: args => listStory(args) }
export const WithIcon: Story = { args: { title: 'Tasks', icon: 'sap-icon://task' }, render: args => listStory(args) }
export const Wrapping: Story = { args: { title: 'A longer title that can wrap when wrapping is enabled', description: 'Additional descriptive text that uses the SAP list item wrapping layout.', wrapping: true }, render: args => listStory(args) }
export const Expandable: Story = { args: { id: 'standard-list-item-expandable', title: 'A long title that expands when requested by the user', description: 'A long description that expands when requested by the user', wrapping: true, wrapCharLimit: 24 }, render: args => listStory(args) }
export const Unread: Story = { args: { title: 'Unread item', description: null, unread: true }, render: args => listStory(args) }
export const Navigation: Story = { args: { title: 'Open item', description: null, type: 'Navigation', navigated: true }, render: args => listStory(args) }
export const Active: Story = { args: { title: 'Action item', description: null, type: 'Active' }, render: args => listStory(args) }
export const Hovered: Story = { args: { title: 'Action item', description: null, type: 'Active' }, render: args => listStory(args) }
export const Focused: Story = { args: { title: 'Action item', description: null, type: 'Active' }, render: args => listStory(args) }
export const Pressed: Story = { args: { title: 'Action item', description: null, type: 'Active' }, render: args => listStory(args) }
export const IconWithoutInset: Story = { args: { title: 'Tasks', description: null, icon: 'sap-icon://task', iconInset: false }, render: args => listStory(args) }
export const InvertedInfo: Story = { args: { title: 'Completed task', description: null, info: 'Done', infoState: 'Success', infoStateInverted: true }, render: args => listStory(args) }
export const RightToLeftTitle: Story = { args: { title: 'العنوان', description: null, titleTextDirection: 'RTL', info: 'مكتمل', infoTextDirection: 'RTL' }, render: args => listStory(args) }
export const WithAction: Story = {
  args: { id: 'standard-list-item-action', title: 'Project documentation' },
  render: args => h('ul', {
    class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl',
    style: 'width:24rem;margin:0;padding:0;list-style:none',
  }, [h(Ui5StandardListItem, args, {
    actions: () => h(Ui5ListItemAction, { id: 'open-documentation', icon: 'sap-icon://action', text: 'Open documentation' }),
  })]),
}
export const WithNavigationAction: Story = {
  args: { id: 'standard-list-item-navigation-action', title: 'Open project' },
  render: args => h('ul', {
    class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl',
    style: 'width:24rem;margin:0;padding:0;list-style:none',
  }, [h(Ui5StandardListItem, args, {
    actions: () => h(Ui5ListItemAction, { type: 'Navigation' }),
  })]),
}
