import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5ActionListItem from './Ui5ActionListItem.vue'
import Ui5ListItemAction from './Ui5ListItemAction.vue'

// `dir` is a story-only arg applied to the wrapping list container.
type ActionListItemStoryArgs = InstanceType<typeof Ui5ActionListItem>['$props'] & { dir?: 'ltr' | 'rtl' }

const meta = {
  title: 'sap.m/ActionListItem',
  component: Ui5ActionListItem,
  args: { text: 'Open settings' },
} satisfies Meta<ActionListItemStoryArgs>

export default meta
type Story = StoryObj<ActionListItemStoryArgs>

function listStory(args: ActionListItemStoryArgs) {
  return h('ul', {
    class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl',
    style: 'width:24rem;margin:0;padding:0;list-style:none',
  }, [h(Ui5ActionListItem, args)])
}

export const Basic: Story = { render: args => listStory(args) }
export const Empty: Story = { args: { text: null }, render: args => listStory(args) }
export const Unread: Story = { args: { text: 'New action', unread: true }, render: args => listStory(args) }
export const Highlighted: Story = { args: { text: 'Important action', highlight: 'Warning', highlightText: 'Requires attention' }, render: args => listStory(args) }
export const Navigation: Story = { args: { text: 'Open destination', type: 'Navigation', navigated: true }, render: args => listStory(args) }
export const RightToLeft: Story = { args: { text: 'إجراء جديد', dir: 'rtl' }, render: args => listStory(args) }
export const WithActions: Story = {
  render: args => h('ul', {
    class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl',
    style: 'width:24rem;margin:0;padding:0;list-style:none',
  }, [h(Ui5ActionListItem, args, { actions: () => h(Ui5ListItemAction, { id: 'action-list-item-more', icon: 'sap-icon://overflow', text: 'More actions' }) })]),
}
