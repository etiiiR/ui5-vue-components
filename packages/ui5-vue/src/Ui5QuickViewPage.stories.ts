import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5QuickViewPage from './Ui5QuickViewPage.vue'

const meta = {
  title: 'sap.m/QuickViewPage',
  component: Ui5QuickViewPage,
  args: {
    header: 'Supplier',
    title: 'ACME Corporation',
    description: 'Industrial materials and services',
    groups: [
      { heading: 'Contact', elements: [{ label: 'Email', value: 'info@example.com', type: 'email' }, { label: 'Phone', value: '+49 6227 7-0', type: 'phone' }] },
      { heading: 'Address', elements: [{ label: 'City', value: 'Walldorf' }, { label: 'Details', value: 'Main office', type: 'pageLink', pageLinkId: 'address' }] },
    ],
  },
  render: args => ({
    components: { Ui5QuickViewPage },
    setup: () => ({ args }),
    template: '<div style="width:24rem;border:1px solid #89919a"><Ui5QuickViewPage v-bind="args" /></div>',
  }),
} satisfies Meta<typeof Ui5QuickViewPage>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
