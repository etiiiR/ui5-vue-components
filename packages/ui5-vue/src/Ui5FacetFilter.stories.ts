import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5FacetFilter from './Ui5FacetFilter.vue'

const meta = {
  title: 'sap.m/FacetFilter',
  component: Ui5FacetFilter,
  args: {
    lists: [
      { key: 'region', title: 'Region', items: [{ key: 'eu', text: 'Europe', count: 12 }, { key: 'na', text: 'North America', count: 8 }] },
      { key: 'status', title: 'Status', items: [{ key: 'open', text: 'Open', count: 4 }, { key: 'closed', text: 'Closed', count: 16 }] },
    ],
  },
} satisfies Meta<typeof Ui5FacetFilter>

export default meta
type Story = StoryObj<typeof meta>
export const Simple: Story = {}
export const Summary: Story = { args: { showSummaryBar: true } }
export const Light: Story = { args: { type: 'Light', showReset: false } }
