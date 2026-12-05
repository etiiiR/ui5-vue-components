import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5StandardTreeItem from './Ui5StandardTreeItem.vue'

const meta = {
  title: 'sap.m/StandardTreeItem',
  component: Ui5StandardTreeItem,
  args: { title: 'Products', level: 0, leaf: false, expanded: true },
} satisfies Meta<typeof Ui5StandardTreeItem>

export default meta
type Story = StoryObj<typeof meta>

function treeStory(items: Array<Record<string, unknown>>) {
  return h('ul', { class: 'sapMList sapMListBGSolid sapMListShowSeparatorsAll sapMListUl', style: 'width:24rem;margin:0;padding:0;list-style:none' }, items.map((args, index) => h(Ui5StandardTreeItem, { key: index, ...args })))
}

export const Basic: Story = {
  render: args => treeStory([
    { ...args, id: 'tree-root', treeContext: { level: 0, deepestLevel: 2, leaf: false, expanded: true } },
    { title: 'Hardware', icon: 'sap-icon://folder-blank', treeContext: { level: 1, deepestLevel: 2, leaf: false, expanded: false } },
    { title: 'Monitor', icon: 'sap-icon://product', treeContext: { level: 2, deepestLevel: 2, leaf: true } },
  ]),
}

export const Selected: Story = {
  args: { title: 'Monitor', icon: 'sap-icon://product', selected: true, leaf: true, level: 2 },
  render: args => treeStory([{ ...args, treeContext: { level: 2, deepestLevel: 2, leaf: true } }]),
}
