import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5ColumnListItem from './Ui5ColumnListItem.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.m/Table/ColumnListItem',
  id: 'sap-m-columnlistitem',
  component: Ui5ColumnListItem,
  args: { type: 'Inactive' },
} satisfies Meta<typeof Ui5ColumnListItem>

export default meta
type Story = StoryObj<typeof meta>

function tableStory(args: Record<string, unknown>) {
  const hasNavigation = args.type === 'Navigation'
  return h('div', { class: ['sapMList', 'sapMListShowSeparatorsAll', args.type === 'Navigation' && 'sapMListTblHasNav'] }, [
    h('table', { class: 'sapMListTbl sapMListTblCnt', style: 'width:36rem;border-collapse:separate;border-spacing:0;table-layout:fixed' }, [
      h('colgroup', [
        h('col', { style: 'width:0' }),
        h('col', { style: `width:${hasNavigation ? 268.109375 : 291.9375}px` }),
        h('col', { style: `width:${hasNavigation ? 260.890625 : 284.0625}px` }),
        h('col', { style: `width:${hasNavigation ? 44 : 0}px` }),
        h('col', { style: `width:${hasNavigation ? 3 : 0}px` }),
      ]),
      h('thead', [h('tr', { class: 'sapMListTblHeader' }, [h('th', 'Product'), h('th', 'Price')])]),
      h('tbody', [h(Ui5ColumnListItem, args, {
        default: () => [h(Ui5Text, { text: 'Laptop' }), h(Ui5Text, { text: '$ 1,299' })],
      })]),
    ]),
  ])
}

export const Basic: Story = { render: args => tableStory(args) }
export const Navigation: Story = { args: { type: 'Navigation', navigated: true }, render: args => tableStory(args) }
