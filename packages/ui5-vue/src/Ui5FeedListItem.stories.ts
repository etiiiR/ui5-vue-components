import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5FeedListItem from './Ui5FeedListItem.vue'
import Ui5FeedListItemAction from './Ui5FeedListItemAction.vue'

const meta = {
  title: 'sap.m/FeedListItem',
  component: Ui5FeedListItem,
  args: { type: 'Inactive', sender: 'Jane Doe', text: 'This is a feed update with a link to https://ui5.sap.com.', timestamp: '2 hours ago', info: 'Project Aurora' },
} satisfies Meta<typeof Ui5FeedListItem>

export default meta
type Story = StoryObj<typeof meta>

function feedList(args: Record<string, unknown>) {
  return h('ul', { class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl', style: 'width:38rem;margin:0;padding:0;list-style:none' }, [h(Ui5FeedListItem, args)])
}

export const Basic: Story = { render: args => feedList(args) }
export const ExpandableText: Story = {
  args: { maxCharacters: 70, text: 'A longer feed entry demonstrates the show more and show less behavior while preserving the formatted text content and the associated sender information.' },
  render: args => feedList(args),
}
export const WithoutIcon: Story = { args: { showIcon: false }, render: args => feedList(args) }
export const WithActions: Story = {
  render: args => h('ul', { class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl', style: 'width:38rem;margin:0;padding:0;list-style:none' }, [
    h(Ui5FeedListItem, args, {
      actions: () => [
        h(Ui5FeedListItemAction, { icon: 'sap-icon://accept', text: 'Approve', itemKey: 'approve' }),
        h(Ui5FeedListItemAction, { icon: 'sap-icon://decline', text: 'Reject', itemKey: 'reject', enabled: false }),
      ],
    }),
  ]),
}
