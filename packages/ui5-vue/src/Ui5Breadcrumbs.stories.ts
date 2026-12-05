import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Breadcrumbs from './Ui5Breadcrumbs.vue'

const meta = {
  title: 'sap.m/Breadcrumbs',
  component: Ui5Breadcrumbs,
  args: {
    links: [
      { id: 'home-link', text: 'Home', href: '#home' },
      { id: 'products-link', text: 'Products', href: '#products' },
    ],
    currentLocationText: 'Product details',
  },
  render: args => ({
    components: { Ui5Breadcrumbs },
    setup: () => ({ args }),
    template: '<Ui5Breadcrumbs v-bind="args" />',
  }),
} satisfies Meta<typeof Ui5Breadcrumbs>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: { currentLocationText: 'Product details' } }
export const DoubleSlash: Story = { args: { separatorStyle: 'DoubleSlash' } }
export const GreaterThan: Story = { args: { separatorStyle: 'GreaterThan' } }
export const CurrentLocationLink: Story = { args: { currentLocation: { id: 'current-location', text: 'Product details', href: '#details' }, currentLocationText: null } }
