import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5SplitApp from './Ui5SplitApp.vue'

const meta = {
  title: 'sap.m/SplitApp',
  component: Ui5SplitApp,
  args: {
    width: '48rem',
    height: '24rem',
    masterPages: [{ id: 'master-home', title: 'Products' }, { id: 'master-favorites', title: 'Favorites' }],
    detailPages: [{ id: 'detail-home', title: 'Select a product' }, { id: 'detail-product', title: 'Product details' }],
    initialMaster: 'master-home',
    initialDetail: 'detail-home',
    homeIcon: { phone: '/assets/logo.svg', tablet: '/assets/logo.svg' },
  },
} satisfies Meta<typeof Ui5SplitApp>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const StretchCompress: Story = { args: { mode: 'StretchCompressMode' } }
export const Popover: Story = { args: { mode: 'PopoverMode' } }
