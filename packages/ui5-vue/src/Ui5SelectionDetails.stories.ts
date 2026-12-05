import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5SelectionDetails from './Ui5SelectionDetails.vue'

const meta = {
  title: 'sap.m/SelectionDetails',
  component: Ui5SelectionDetails,
  args: {
    items: [
      { id: 'revenue', lines: [{ label: 'Quarter', value: 'Q4 2026' }, { label: 'Revenue', value: 125000, unit: 'EUR' }] },
      { id: 'cost', lines: [{ label: 'Quarter', value: 'Q4 2026' }, { label: 'Costs', displayValue: '84,000 EUR' }] },
    ],
    actions: [{ id: 'export', text: 'Export' }],
  },
} satisfies Meta<typeof Ui5SelectionDetails>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const WrappedLabels: Story = { args: { wrapLabels: true } }
/** Vue API extension: an optional item title leading the lines (SelectionDetailsItem has no title). */
export const ItemTitles: Story = {
  args: {
    items: [
      { id: 'revenue', title: 'Revenue', lines: [{ label: 'Quarter', value: 'Q4 2026' }, { label: 'Revenue', value: 125000, unit: 'EUR' }] },
      { id: 'cost', title: 'Costs', lines: [{ label: 'Quarter', value: 'Q4 2026' }, { label: 'Costs', displayValue: '84,000 EUR' }] },
    ],
  },
}
