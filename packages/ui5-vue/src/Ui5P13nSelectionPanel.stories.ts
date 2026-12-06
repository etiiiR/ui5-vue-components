import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5P13nSelectionPanel from './Ui5P13nSelectionPanel.vue'

const meta = {
  title: 'sap.m/p13n/SelectionPanel',
  component: Ui5P13nSelectionPanel,
} satisfies Meta<typeof Ui5P13nSelectionPanel>
export default meta
type Story = StoryObj<typeof meta>

/** The selection panel: a multi-select table of fields with draggable rows. */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 500px' }, [h(Ui5P13nSelectionPanel, {
    id: 'sp',
    items: [{ name: 'a', label: 'Alpha', visible: true }, { name: 'b', label: 'Beta', visible: false }, { name: 'c', label: 'Gamma', visible: true }],
  })]),
}

/** With the header toolbar (search field and "Hide (All) Unselected" switch), the count and the active column. */
export const WithHeader: Story = {
  render: () => () => h('div', { style: 'width: 600px' }, [h(Ui5P13nSelectionPanel, {
    id: 'sph',
    showHeader: true,
    enableCount: true,
    activeColumn: 'Active',
    items: [{ name: 'a', label: 'Alpha', visible: true }, { name: 'b', label: 'Beta', visible: false }, { name: 'c', label: 'Gamma', visible: true }],
  })]),
}
