import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Page from './Ui5Page.vue'
import Ui5SplitContainer from './Ui5SplitContainer.vue'

const meta = {
  title: 'sap.m/SplitContainer',
  component: Ui5SplitContainer,
  args: {
    width: '48rem',
    height: '24rem',
    masterPages: [{ id: 'master-home', title: 'Products' }, { id: 'master-favorites', title: 'Favorites' }],
    detailPages: [{ id: 'detail-home', title: 'Select a product' }, { id: 'detail-product', title: 'Product details' }],
    initialMaster: 'master-home',
    initialDetail: 'detail-home',
  },
  render: args => ({
    components: { Ui5SplitContainer, Ui5Page },
    setup: () => ({ args }),
    template: '<Ui5SplitContainer v-bind="args"><template #masterPage="{ page }"><Ui5Page :id="page.id" :title="page.title" /></template><template #detailPage="{ page }"><Ui5Page :id="page.id" :title="page.title" /></template></Ui5SplitContainer>',
  }),
} satisfies Meta<typeof Ui5SplitContainer>

export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const StretchCompress: Story = { args: { mode: 'StretchCompressMode' } }
export const MasterHidden: Story = { args: { mode: 'HideMode' } }
export const PopoverMode: Story = { args: { mode: 'PopoverMode' } }
