import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5QuickView from './Ui5QuickView.vue'
import Ui5QuickViewPage from './Ui5QuickViewPage.vue'

const supplierGroups = [
  { heading: 'Contact', elements: [{ label: 'Email', value: 'info@example.com', type: 'email' as const }, { label: 'Phone', value: '+49 6227 7-0', type: 'phone' as const }] },
  { heading: 'Address', elements: [{ label: 'City', value: 'Walldorf' }] },
]

const meta = {
  title: 'sap.m/QuickView',
  component: Ui5QuickView,
  args: { pages: [{ id: 'supplier', title: 'Supplier' }], initialPage: 'supplier' },
  render: args => ({
    components: { Ui5QuickView, Ui5QuickViewPage },
    setup: () => ({ args, supplierGroups, quickView: ref<InstanceType<typeof Ui5QuickView> | null>(null) }),
    template: '<div style="height:24rem;padding:6rem"><button @click="quickView?.openBy($event.currentTarget)">Open QuickView</button><Ui5QuickView ref="quickView" v-bind="args" v-slot:page="{ page }"><Ui5QuickViewPage :page-id="page.id" :header="page.title" title="ACME Corporation" description="Industrial materials and services" :groups="supplierGroups" /></Ui5QuickView></div>',
  }),
} satisfies Meta<typeof Ui5QuickView>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
