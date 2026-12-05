import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5QuickViewBase from './Ui5QuickViewBase.vue'

const meta = {
  title: 'sap.m/QuickViewBase',
  component: Ui5QuickViewBase,
  args: { pages: [{ id: 'object', title: 'Supplier' }, { id: 'address', title: 'Address' }], initialPage: 'object' },
  render: args => ({
    components: { Ui5QuickViewBase },
    setup: () => ({ args }),
    template: '<div style="width:24rem;height:20rem;border:1px solid #89919a"><Ui5QuickViewBase v-bind="args" v-slot:page="{ page, navigate }"><div style="padding:1rem"><strong>{{ page.title }}</strong><p>{{ page.id === \'object\' ? \'ACME Corporation\' : \'Walldorf, Germany\' }}</p><button v-if="page.id === \'object\'" @click="navigate(\'address\')">Address</button></div></Ui5QuickViewBase></div>',
  }),
} satisfies Meta<typeof Ui5QuickViewBase>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
