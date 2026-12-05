import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5CustomTreeItem from './Ui5CustomTreeItem.vue'

const meta = {
  title: 'sap.m/CustomTreeItem',
  component: Ui5CustomTreeItem,
  args: { type: 'Inactive' },
} satisfies Meta<typeof Ui5CustomTreeItem>

export default meta
type Story = StoryObj<typeof meta>

function treeStory(items: Array<Record<string, unknown>>) {
  return h('ul', { class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl', style: 'width:24rem;margin:0;padding:0;list-style:none' }, items.map((args, index) => h(Ui5CustomTreeItem, { key: index, ...args })))
}

export const Basic: Story = {
  render: () => treeStory([
    { id: 'custom-tree-root', level: 0, leaf: false, expanded: true, content: [h('strong', 'Products')] },
    { id: 'custom-tree-child', level: 1, leaf: true, content: [h('span', 'Monitor'), h('small', ' · 27 inch')] },
  ]),
}

export const Selected: Story = {
  args: { selected: true, level: 1, leaf: true },
  render: args => treeStory([{ ...args, content: [h('span', 'Selected custom node')] }]),
}
