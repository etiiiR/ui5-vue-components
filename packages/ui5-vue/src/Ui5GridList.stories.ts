import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5GridList from './Ui5GridList.vue'
import Ui5GridListItem from './Ui5GridListItem.vue'

const meta = {
  title: 'sap.f/GridList',
  component: Ui5GridList,
} satisfies Meta<typeof Ui5GridList>
export default meta
type Story = StoryObj<typeof meta>

function list(mode: 'None' | 'MultiSelect') {
  return () => () => h('div', { style: 'width: 900px' }, [h(Ui5GridList, { id: 'gl', mode, headerText: 'Header' }, () => [1, 2, 3, 4].map(index =>
    h(Ui5GridListItem, { id: `gl-${index}`, counter: index, highlight: index === 2 ? 'Success' : 'None', type: index === 3 ? 'Active' : 'Inactive' }, () => `Item ${index}`),
  ))])
}

/** Items in a CSS grid, with counter, highlight and an active item. */
export const Default: Story = { render: list('None') }
export const MultiSelect: Story = { render: list('MultiSelect') }
