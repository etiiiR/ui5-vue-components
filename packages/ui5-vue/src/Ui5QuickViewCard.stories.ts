import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5QuickViewCard from './Ui5QuickViewCard.vue'

const meta = {
  title: 'sap.m/QuickViewCard',
  component: Ui5QuickViewCard,
  args: { pages: [{ id: 'supplier', title: 'Supplier' }], initialPage: 'supplier' },
  render: args => ({
    components: { Ui5QuickViewCard },
    setup: () => ({ args }),
    template: '<div style="width:24rem;height:24rem;border:1px solid #89919a"><Ui5QuickViewCard v-bind="args" v-slot:page="{ page }"><div style="padding:1rem"><strong>{{ page.title }}</strong><p>ACME Corporation</p></div></Ui5QuickViewCard></div>',
  }),
} satisfies Meta<typeof Ui5QuickViewCard>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
