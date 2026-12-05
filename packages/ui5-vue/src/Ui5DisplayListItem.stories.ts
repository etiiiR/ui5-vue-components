import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5DisplayListItem from './Ui5DisplayListItem.vue'

const meta = {
  title: 'sap.m/DisplayListItem',
  component: Ui5DisplayListItem,
  args: { label: 'Customer', value: 'Northwind Traders' },
} satisfies Meta<typeof Ui5DisplayListItem>

export default meta
type Story = StoryObj<typeof meta>

function listStory(args: Record<string, unknown>, width = '24rem') {
  return h('ul', {
    class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl',
    style: `width:${width};margin:0;padding:0;list-style:none`,
  }, [h(Ui5DisplayListItem, args)])
}

export const Basic: Story = { render: args => listStory(args) }
export const RightToLeftValue: Story = { args: { label: 'Kunde', value: 'شركة الشمال', valueTextDirection: 'RTL' }, render: args => listStory(args) }
export const Unread: Story = { args: { label: 'Status', value: 'Unread', unread: true }, render: args => listStory(args) }
export const Highlighted: Story = { args: { label: 'Status', value: 'Delayed', highlight: 'Warning', highlightText: 'Delivery is delayed' }, render: args => listStory(args) }
export const Narrow: Story = {
  args: {
    label: 'Customer account display label with lengthy text',
    value: 'Northwind Traders International Holdings and Subsidiaries',
  },
  render: args => listStory(args, '14rem'),
}
