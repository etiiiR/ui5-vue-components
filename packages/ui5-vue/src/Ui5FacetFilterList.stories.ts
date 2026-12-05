import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5FacetFilterItem from './Ui5FacetFilterItem.vue'
import Ui5FacetFilterList from './Ui5FacetFilterList.vue'

const meta = {
  title: 'sap.m/FacetFilterList',
  component: Ui5FacetFilterList,
  args: { title: 'Region', facetKey: 'region', mode: 'MultiSelect', items: [{ id: 'eu', title: 'Europe', selected: true }, { id: 'na', title: 'North America' }] },
  render: args => h(Ui5FacetFilterList, { ...args, items: [] }, {
    itemControls: () => args.items?.map(item => h(Ui5FacetFilterItem, { id: item.id, text: item.title, selected: item.selected })),
  }),
} satisfies Meta<typeof Ui5FacetFilterList>

export default meta
type Story = StoryObj<typeof meta>

export const MultiSelect: Story = {}
export const SingleSelect: Story = { args: { mode: 'SingleSelectMaster', multiSelect: false } }
export const Inactive: Story = { args: { active: false } }
