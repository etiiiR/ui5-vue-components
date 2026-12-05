import type { Meta, StoryObj } from '@storybook/vue3'
import Ui5ObjectHeader from './Ui5ObjectHeader.vue'

const meta = {
  title: 'sap/m/ObjectHeader',
  component: Ui5ObjectHeader,
  args: {
    title: 'Sales Order 500001234',
    intro: 'In Process',
    number: '12,450.00',
    numberUnit: 'EUR',
    responsive: true,
    fullScreenOptimized: true,
    attributes: [{ text: 'Customer: Northwind Traders' }, { text: 'Created: 19 Oct 2026' }],
    statuses: [{ text: 'In Process', state: 'Information' }, { text: 'Payment received', state: 'Success' }],
  },
} satisfies Meta<typeof Ui5ObjectHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Responsive: Story = {}
export const Classic: Story = { args: { responsive: false, fullScreenOptimized: false } }
export const Condensed: Story = { args: { condensed: true, responsive: false, numberState: 'Success' } }
