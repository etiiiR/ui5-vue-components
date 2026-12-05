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

// Scenarios of the OpenUI5 ObjectHeader sample gallery, with this library's own sample data.
export const WithImage: Story = { args: { responsive: false, fullScreenOptimized: false, icon: 'sap-icon://product', iconAlt: 'Product' } }
export const CircleImage: Story = { args: { responsive: false, fullScreenOptimized: false, icon: 'sap-icon://customer', iconAlt: 'Customer', imageShape: 'Circle', title: 'Northwind Traders', intro: 'Key account since 2019' } }
export const ActiveTitle: Story = { args: { responsive: false, fullScreenOptimized: false, titleActive: true, introActive: true, iconActive: true, icon: 'sap-icon://sales-order' } }
export const TitleSelector: Story = { args: { responsive: false, fullScreenOptimized: false, showTitleSelector: true, titleSelectorTooltip: 'Switch sales order' } }
export const Markers: Story = {
  args: {
    responsive: false,
    fullScreenOptimized: false,
    markers: [{ type: 'Favorite' }, { type: 'Flagged' }, { type: 'Draft' }, { type: 'Locked', text: 'Locked by J. Meyer' }],
  },
}
export const ResponsiveWithAdditionalNumbers: Story = {
  args: {
    additionalNumbers: [{ number: '11,800.00', unit: 'EUR' }],
    numberState: 'Success',
    backgroundDesign: 'Solid',
  },
}
export const ResponsiveMinimal: Story = { args: { attributes: [], statuses: [], intro: undefined, number: undefined, numberUnit: undefined } }
export const ResponsiveTransparent: Story = { args: { backgroundDesign: 'Transparent', icon: 'sap-icon://sales-order' } }
