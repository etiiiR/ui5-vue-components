import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Slider from './Ui5Slider.vue'
import Ui5ViewSettingsDialog from './Ui5ViewSettingsDialog.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/ViewSettingsDialog',
  component: Ui5ViewSettingsDialog,
  args: {
    title: 'View Settings',
    sortItems: [{ key: 'name', text: 'Name' }, { key: 'price', text: 'Price' }],
    groupItems: [{ key: 'category', text: 'Category' }, { key: 'supplier', text: 'Supplier' }],
    presetFilterItems: [{ key: 'available', text: 'Available products' }],
    filterItems: [
      { key: 'category', text: 'Category', values: [{ key: 'accessories', text: 'Accessories' }, { key: 'displays', text: 'Displays' }] },
      { key: 'supplier', text: 'Supplier', values: [{ key: 'cedar', text: 'Cedar' }, { key: 'other', text: 'Other' }] },
    ],
  },
} satisfies Meta<typeof Ui5ViewSettingsDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: { open: true } }
export const SortOnly: Story = { args: { open: true, groupItems: [], presetFilterItems: [], filterItems: [] } }
export const CustomFilterItem: Story = {
  args: {
    open: true,
    filterItems: [
      { key: 'category', text: 'Category', values: [{ key: 'accessories', text: 'Accessories' }, { key: 'displays', text: 'Displays' }] },
      { key: 'price', text: 'Price', filterCount: 1, selected: true, customControl: h(Ui5Slider, { id: 'price-slider', value: 40, width: '100%' }) },
    ],
  },
}
