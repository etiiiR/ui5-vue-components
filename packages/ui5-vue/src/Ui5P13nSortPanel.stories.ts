import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5P13nGroupPanel from './Ui5P13nGroupPanel.vue'
import Ui5P13nSortPanel from './Ui5P13nSortPanel.vue'

const meta = {
  title: 'sap.m/p13n/SortPanel',
  component: Ui5P13nSortPanel,
} satisfies Meta<typeof Ui5P13nSortPanel>
export default meta
type Story = StoryObj<typeof meta>

const items = [{ name: 'a', label: 'Alpha', sorted: true, descending: false }, { name: 'b', label: 'Beta' }, { name: 'c', label: 'Gamma' }]

/** One sorted field and the empty row to add the next sort criterion. */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 500px' }, [h(Ui5P13nSortPanel, { id: 'sop', items })]),
}
/** The group panel: group criteria with a remove button. */
export const GroupPanel: Story = {
  render: () => () => h('div', { style: 'width: 500px' }, [h(Ui5P13nGroupPanel, { id: 'gp', items: [{ name: 'a', label: 'Alpha', grouped: true, showIfGrouped: true }, { name: 'b', label: 'Beta' }] })]),
}
